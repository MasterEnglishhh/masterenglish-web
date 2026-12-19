import assert from "node:assert/strict";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, it, vi } from "vitest";
import type { ApiResult } from "@/lib/http/result";
import type {
  ActiveAttempt,
  AttemptSubmit,
  SaveAnswerResponse,
} from "../../shared/model/practice.model";
import { useAttemptSession } from "../hooks/use-attempt-session";

const routes: string[] = [];
let fetchHandler: (id: string) => Promise<ApiResult<ActiveAttempt>>;
let saveHandler: () => Promise<ApiResult<SaveAnswerResponse>>;
let submitHandler: () => Promise<ApiResult<AttemptSubmit>>;

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: (path: string) => routes.push(path) }),
}));

vi.mock("@/features/learning", () => ({
  useStudySession: () => ({ warning: null }),
}));

vi.mock("../../shared/api/practice.api", () => ({
  fetchAttempt: (id: string) => fetchHandler(id),
  saveAnswer: () => saveHandler(),
  submitAttempt: () => submitHandler(),
  isUncertain: (result: ApiResult<unknown>) =>
    !result.ok &&
    (result.error.status === 0 ||
      result.error.status >= 500 ||
      (result.error.status >= 200 && result.error.status < 300)),
}));

const baseAttempt: ActiveAttempt = {
  id: "attempt",
  category: "TOEIC",
  attemptMode: "PRACTICE",
  status: "IN_PROGRESS",
  source: { type: "PRACTICE_SET", practiceSetId: null, topicIds: [] },
  totalCount: 1,
  startedAt: "2026-12-01T00:00:00Z",
  lastActiveAt: "2026-12-01T00:00:00Z",
  deadlineAt: null,
  groups: [],
  questions: [],
  savedAnswers: { q: { selectedOptionId: null, version: 0 } },
};

describe("useAttemptSession", () => {
  beforeEach(() => {
    routes.length = 0;
    fetchHandler = async () => ({ ok: true, data: baseAttempt });
    saveHandler = async () => ({
      ok: true,
      data: {
        snapshotId: "q",
        selectedOptionId: "a",
        version: 1,
        answeredAt: null,
      },
    });
    submitHandler = async () => ({
      ok: true,
      data: {
        attemptId: "attempt",
        status: "SUBMITTED",
        resultsUrl: "/api/v1/attempts/attempt/results",
        result: {
          totalCount: 1,
          correctCount: 1,
          wrongCount: 0,
          unansweredCount: 0,
          accuracyPercent: 100,
          listeningCorrect: null,
          readingCorrect: null,
          partBreakdown: [],
          submittedAt: "2026-12-01T00:00:00Z",
          effectiveFinishedAt: "2026-12-01T00:00:00Z",
          submitReason: "MANUAL",
          durationSeconds: 10,
        },
      },
    });
  });

  it("uncertain submit locks further choices and retry opens confirmed results", async () => {
    let submits = 0;
    let writes = 0;
    saveHandler = async () => {
      writes++;
      return {
        ok: true,
        data: {
          snapshotId: "q",
          selectedOptionId: "a",
          version: 1,
          answeredAt: null,
        },
      };
    };
    submitHandler = async () => {
      submits++;
      return submits === 1
        ? {
            ok: false,
            error: {
              code: "SERVER_ERROR",
              message: "Thử lại",
              status: 503,
              retryable: true,
            },
          }
        : {
            ok: true,
            data: {
              attemptId: "attempt",
              status: "SUBMITTED",
              resultsUrl: "/api/v1/attempts/attempt/results",
              result: {
                totalCount: 1,
                correctCount: 1,
                wrongCount: 0,
                unansweredCount: 0,
                accuracyPercent: 100,
                listeningCorrect: null,
                readingCorrect: null,
                partBreakdown: [],
                submittedAt: "2026-12-01T00:00:00Z",
                effectiveFinishedAt: "2026-12-01T00:00:00Z",
                submitReason: "MANUAL",
                durationSeconds: 10,
              },
            },
          };
    };

    const { result, unmount } = renderHook(() =>
      useAttemptSession(baseAttempt)
    );
    try {
      await act(async () => result.current.submit());
      assert.equal(result.current.submitUncertain, true);
      await act(async () => result.current.select("q", "a"));
      assert.equal(writes, 0);
      await act(async () => result.current.submit());
      assert.equal(submits, 2);
      assert.ok(routes.includes("/learn/results?attempt=attempt"));
    } finally {
      unmount();
    }
  });

  it("a submit response after unmount never navigates the next session", async () => {
    let release!: (value: ApiResult<AttemptSubmit>) => void;
    submitHandler = () =>
      new Promise((resolve) => {
        release = resolve;
      });
    const { result, unmount } = renderHook(() =>
      useAttemptSession(baseAttempt)
    );
    let submission!: Promise<void>;
    await act(async () => {
      submission = result.current.submit();
    });
    unmount();
    await act(async () => {
      release({
        ok: true,
        data: {
          attemptId: "attempt",
          status: "SUBMITTED",
          resultsUrl: "/api/v1/attempts/attempt/results",
          result: {
            totalCount: 1,
            correctCount: 1,
            wrongCount: 0,
            unansweredCount: 0,
            accuracyPercent: 100,
            listeningCorrect: null,
            readingCorrect: null,
            partBreakdown: [],
            submittedAt: "2026-12-01T00:00:00Z",
            effectiveFinishedAt: "2026-12-01T00:00:00Z",
            submitReason: "MANUAL",
            durationSeconds: 10,
          },
        },
      });
      await submission;
    });
    assert.deepEqual(routes, []);
  });

  it("same-attempt refreshed props reconcile all displayed saved answers", () => {
    const { result, rerender, unmount } = renderHook(
      (props: ActiveAttempt) => useAttemptSession(props),
      { initialProps: baseAttempt }
    );
    try {
      rerender({
        ...baseAttempt,
        savedAnswers: { q: { selectedOptionId: "other-tab", version: 2 } },
      });
      assert.equal(result.current.saves.selected.q, "other-tab");
      assert.equal(result.current.saves.settled, true);
    } finally {
      unmount();
    }
  });

  it("late deadline response after leaving the page does not navigate", async () => {
    let release!: (value: ApiResult<ActiveAttempt>) => void;
    fetchHandler = () =>
      new Promise((resolve) => {
        release = resolve;
      });
    const { unmount } = renderHook(() =>
      useAttemptSession({ ...baseAttempt, deadlineAt: "2020-01-01T00:00:00Z" })
    );
    await act(async () => {
      await Promise.resolve();
    });
    unmount();
    await act(async () => {
      release({ ok: true, data: { ...baseAttempt, status: "SUBMITTED" } });
    });
    assert.deepEqual(routes, []);
  });

  it("expired deadline locks selection, polls fetchAttempt, and navigates on SUBMITTED", async () => {
    let writes = 0;
    let polls = 0;
    fetchHandler = async () => {
      polls += 1;
      return { ok: true, data: { ...baseAttempt, status: "SUBMITTED" } };
    };
    saveHandler = async () => {
      writes += 1;
      return {
        ok: true,
        data: {
          snapshotId: "q",
          selectedOptionId: "a",
          version: 1,
          answeredAt: null,
        },
      };
    };
    const expiredAttempt: ActiveAttempt = {
      ...baseAttempt,
      deadlineAt: new Date(Date.now() - 1_000).toISOString(),
    };
    const { result, unmount } = renderHook(() =>
      useAttemptSession(expiredAttempt)
    );
    try {
      await act(async () => {
        await Promise.resolve();
      });
      assert.equal(result.current.expired, true);
      await act(async () => result.current.select("q", "a"));
      assert.equal(writes, 0);
      assert.ok(polls >= 1);
      assert.ok(routes.includes("/learn/results?attempt=attempt"));
    } finally {
      unmount();
    }
  });

  it("serverNow clock offset computes remaining time against server clock", () => {
    const clientNow = Date.now();
    const serverNowMs = clientNow + 180_000;
    const deadlineMs = serverNowMs + 60_000;
    const { result, unmount } = renderHook(() =>
      useAttemptSession({
        ...baseAttempt,
        serverNow: new Date(serverNowMs).toISOString(),
        deadlineAt: new Date(deadlineMs).toISOString(),
      })
    );
    try {
      const remaining = result.current.remaining;
      assert.ok(remaining !== null && remaining >= 58 && remaining <= 61);
    } finally {
      unmount();
    }
  });
});
