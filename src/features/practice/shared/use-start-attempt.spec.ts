import assert from "node:assert/strict";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, it, vi } from "vitest";
import type { ApiResult } from "@/lib/http/result";
import type { ActiveAttempt, StartAttemptInput } from "./model/practice.model";
import { useStartAttempt } from "./use-start-attempt";

const routes: string[] = [];
let startHandler: (
  body: StartAttemptInput,
  key: string
) => Promise<ApiResult<ActiveAttempt>>;

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: (path: string) => routes.push(path) }),
}));

vi.mock("./api/practice.api", () => ({
  startAttempt: (body: StartAttemptInput, key: string) =>
    startHandler(body, key),
  isUncertain: (result: ApiResult<unknown>) =>
    !result.ok &&
    (result.error.status === 0 ||
      result.error.status >= 500 ||
      (result.error.status >= 200 && result.error.status < 300)),
}));

describe("useStartAttempt", () => {
  beforeEach(() => {
    routes.length = 0;
  });

  it("practice start preserves the request key after an unreadable success and routes submitted replay to results", async () => {
    const calls: Array<{ body: StartAttemptInput; key: string }> = [];
    startHandler = async (body, key) => {
      calls.push({ body, key });
      return calls.length === 1
        ? {
            ok: false,
            error: {
              code: "INVALID_RESPONSE",
              message: "retry",
              status: 201,
              retryable: true,
            },
          }
        : {
            ok: true,
            data: {
              id: "attempt",
              status: "SUBMITTED",
            } as unknown as ActiveAttempt,
          };
    };

    const { result, unmount } = renderHook(() => useStartAttempt());
    try {
      await act(async () =>
        result.current.start({
          source: { type: "PRACTICE_SET", practiceSetId: "set" },
        })
      );
      assert.equal(result.current.hasRetry, true);
      await act(async () =>
        result.current.start({
          source: { type: "PRACTICE_SET", practiceSetId: "set" },
        })
      );
      assert.deepEqual(calls[0], calls[1]);
      assert.deepEqual(routes, ["/learn/results?attempt=attempt"]);
    } finally {
      unmount();
    }
  });

  it("practice start resets request key when body changes or reset() is called", async () => {
    const calls: Array<{ body: StartAttemptInput; key: string }> = [];
    startHandler = async (body, key) => {
      calls.push({ body, key });
      return {
        ok: false,
        error: {
          code: "SERVER_ERROR",
          message: "retry",
          status: 503,
          retryable: true,
        },
      };
    };

    const { result, unmount } = renderHook(() => useStartAttempt());
    try {
      await act(async () =>
        result.current.start({
          source: {
            type: "PRACTICE_SET",
            practiceSetId: "set",
            partNumbers: [1],
          },
          mode: "PRACTICE",
          timeLimitSeconds: 600,
        })
      );
      assert.equal(result.current.hasRetry, true);

      await act(async () =>
        result.current.start({
          source: { type: "PRACTICE_SET", practiceSetId: "set" },
          mode: "EXAM",
        })
      );
      assert.equal(calls.length, 2);
      assert.notEqual(calls[0].key, calls[1].key);
      assert.equal(calls[1].body.mode, "EXAM");

      act(() => result.current.reset());
      assert.equal(result.current.hasRetry, false);
      assert.equal(result.current.failure, null);
    } finally {
      unmount();
    }
  });

  it("a start response after leaving its page does not redirect the next session", async () => {
    let release!: (value: ApiResult<ActiveAttempt>) => void;
    startHandler = () =>
      new Promise((resolve) => {
        release = resolve;
      });
    const { result, unmount } = renderHook(() => useStartAttempt());
    let starting!: Promise<void>;
    await act(async () => {
      starting = result.current.start({
        source: { type: "PRACTICE_SET", practiceSetId: "set" },
      });
    });
    unmount();
    await act(async () => {
      release({
        ok: true,
        data: {
          id: "attempt",
          status: "IN_PROGRESS",
        } as unknown as ActiveAttempt,
      });
      await starting;
    });
    assert.deepEqual(routes, []);
  });
});
