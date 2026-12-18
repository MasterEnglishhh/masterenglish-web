import assert from "node:assert/strict";
import { act, fireEvent, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, it, vi } from "vitest";
import type { ApiResult } from "@/lib/http/result";
import type { StudySession, StudySource } from "./study-session.api";
import { useStudySession } from "./use-study-session";

let startHandler: (
  sourceType: StudySource,
  id: string
) => Promise<ApiResult<StudySession>>;
let heartbeatHandler: (
  id: string,
  body: { creditToken: string; version: number; active: boolean }
) => Promise<ApiResult<StudySession>>;
let closeHandler: (
  id: string,
  creditToken: string
) => Promise<ApiResult<StudySession>>;

vi.mock("./study-session.api", () => ({
  startStudySession: (sourceType: StudySource, id: string) =>
    startHandler(sourceType, id),
  heartbeatStudySession: (
    id: string,
    body: { creditToken: string; version: number; active: boolean }
  ) => heartbeatHandler(id, body),
  closeStudySession: (id: string, creditToken: string) =>
    closeHandler(id, creditToken),
}));

const sessionData: StudySession = {
  sessionId: "s",
  creditToken: "t",
  version: 0,
  todayActiveMinutes: 10,
  closedAt: null,
  rolledOver: false,
};

describe("useStudySession & study-session.api", () => {
  beforeEach(() => {
    startHandler = async () => ({ ok: true, data: sessionData });
    heartbeatHandler = async () => ({
      ok: false,
      error: {
        code: "CONFLICT",
        message: "conflict",
        status: 409,
        retryable: false,
      },
    });
    closeHandler = async () => ({ ok: true, data: sessionData });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("study heartbeat is serialized and stops after a conflict", async () => {
    vi.useFakeTimers();
    const hasFocusSpy = vi.spyOn(document, "hasFocus").mockReturnValue(true);
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "visible",
    });

    const calls: Array<{
      creditToken: string;
      version: number;
      active: boolean;
    }> = [];
    let release!: (value: ApiResult<StudySession>) => void;
    heartbeatHandler = async (_id, input) => {
      calls.push(input);
      return new Promise((resolve) => {
        release = resolve;
      });
    };

    const { result, unmount } = renderHook(() =>
      useStudySession("LESSON", "10000000-0000-0000-0000-000000000001")
    );

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    await act(async () => {
      vi.advanceTimersByTime(15_000);
      vi.advanceTimersByTime(15_000);
    });
    assert.equal(calls.length, 1);
    assert.equal(calls[0].version, 0);

    await act(async () => {
      release({
        ok: false,
        error: {
          code: "CONFLICT",
          message: "conflict",
          status: 409,
          retryable: false,
        },
      });
    });

    await act(async () => {
      vi.advanceTimersByTime(15_000);
    });
    assert.equal(calls.length, 1);
    assert.ok(result.current.warning);

    unmount();
    hasFocusSpy.mockRestore();
  });

  it("study tracking starts when an initially hidden lesson becomes visible", async () => {
    let starts = 0;
    let closes = 0;
    let visibility = "hidden";
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => visibility,
    });
    vi.spyOn(document, "hasFocus").mockReturnValue(true);

    startHandler = async () => {
      starts += 1;
      return { ok: true, data: sessionData };
    };
    closeHandler = async () => {
      closes += 1;
      return { ok: true, data: sessionData };
    };

    const { unmount } = renderHook(() =>
      useStudySession("LESSON", "10000000-0000-0000-0000-000000000001")
    );

    await act(async () => {
      await Promise.resolve();
    });
    assert.equal(starts, 0);

    visibility = "visible";
    await act(async () => {
      fireEvent(document, new Event("visibilitychange"));
      await Promise.resolve();
    });
    assert.equal(starts, 1);

    unmount();
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    assert.equal(closes, 1);
  });

  it("phiên học flashcard gửi wordSenseId để tính vào phút học", async () => {
    const actual = await vi.importActual<typeof import("./study-session.api")>(
      "./study-session.api"
    );
    const originalFetch = globalThis.fetch;
    const sent: Array<[string, Record<string, unknown>]> = [];
    globalThis.fetch = async (path, init) => {
      if (String(path).endsWith("/auth/csrf")) {
        return Response.json({ headerName: "X-XSRF-TOKEN", token: "csrf" });
      }
      sent.push([String(path), JSON.parse(String(init?.body ?? "{}"))]);
      return Response.json(sessionData);
    };
    try {
      await actual.startStudySession(
        "FLASHCARD",
        "10000000-0000-0000-0000-000000000002"
      );
      assert.equal(sent[0][0], "/api/v1/study-sessions");
      assert.equal(sent[0][1].sourceType, "FLASHCARD");
      assert.equal(
        sent[0][1].wordSenseId,
        "10000000-0000-0000-0000-000000000002"
      );
      assert.equal("attemptId" in sent[0][1], false);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
