import assert from "node:assert/strict";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { FormEvent } from "react";
import { beforeEach, describe, it, vi } from "vitest";
import type { ApiResult } from "@/lib/http/result";
import type { StartAttemptInput } from "@/features/practice";
import { useGrammarPractice } from "./use-grammar-practice";
import { useMixedPractice } from "./use-mixed-practice";

const topicId = "10000000-0000-0000-0000-000000000001";
const submitEvent = { preventDefault() {} } as unknown as FormEvent;

let paths: string[] = [];
let startAttemptHandler: (
  body: StartAttemptInput,
  key: string
) => Promise<ApiResult<{ id: string; status: string }>>;

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: (path: string) => paths.push(path) }),
}));

vi.mock("../grammar.api", () => ({
  fetchExercises: async () => ({
    ok: true,
    data: { topicId, availableQuestions: 20 },
  }),
}));

vi.mock("@/features/practice/shared/api/practice.api", () => ({
  isUncertain: (result: ApiResult<unknown>) =>
    !result.ok &&
    (result.error.status === 0 ||
      result.error.status >= 500 ||
      (result.error.status >= 200 && result.error.status < 300)),
  startAttempt: (body: StartAttemptInput, key: string) =>
    startAttemptHandler(body, key),
}));

describe("grammar practice hooks", () => {
  beforeEach(() => {
    paths = [];
    startAttemptHandler = async () => ({
      ok: true,
      data: { id: topicId, status: "IN_PROGRESS" },
    });
  });

  async function mountGrammar() {
    const hook = renderHook(() => useGrammarPractice(topicId));
    await waitFor(() =>
      assert.equal(hook.result.current.data?.availableQuestions, 20)
    );
    return hook;
  }

  it("grammar start retains its key and payload after an unreadable success, then resumes the server attempt", async () => {
    const calls: Array<{ body: StartAttemptInput; key: string }> = [];
    startAttemptHandler = async (body, key) => {
      calls.push({ body, key });
      return calls.length === 1
        ? {
            ok: false,
            error: {
              code: "INVALID_RESPONSE",
              message: "Dữ liệu máy chủ chưa hợp lệ.",
              status: 201,
              retryable: true,
            },
          }
        : { ok: true, data: { id: topicId, status: "IN_PROGRESS" } };
    };

    const { result } = await mountGrammar();
    await act(async () => result.current.start(submitEvent));
    assert.equal(result.current.retrying, true);

    await act(async () => result.current.start(submitEvent));
    assert.deepEqual(calls[1], calls[0]);
    assert.equal(paths[0], `/learn/practice?attempt=${topicId}`);
  });

  it("grammar start is single flight and submitted replay opens results", async () => {
    let release!: (value: ApiResult<{ id: string; status: string }>) => void;
    let calls = 0;
    startAttemptHandler = () => {
      calls += 1;
      return new Promise((resolve) => {
        release = resolve;
      });
    };

    const { result } = await mountGrammar();
    await act(async () => {
      void result.current.start(submitEvent);
      void result.current.start(submitEvent);
    });
    assert.equal(calls, 1);

    await act(async () =>
      release({ ok: true, data: { id: topicId, status: "SUBMITTED" } })
    );
    assert.equal(paths[0], `/learn/results?view=grammar&attempt=${topicId}`);
  });

  it("a definite grammar start rejection allows a corrected request with a new key", async () => {
    const keys: string[] = [];
    startAttemptHandler = async (_body, key) => {
      keys.push(key);
      return {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Tham số không hợp lệ.",
          status: 400,
          retryable: false,
        },
      };
    };

    const { result } = await mountGrammar();
    await act(async () => result.current.start(submitEvent));
    assert.equal(result.current.retrying, false);

    await act(async () => result.current.start(submitEvent));
    assert.notEqual(keys[1], keys[0]);
  });

  it("luyện trộn cần 2–10 chủ điểm rồi gửi đúng nguồn MIXED_GRAMMAR", async () => {
    const bodies: StartAttemptInput[] = [];
    startAttemptHandler = async (body) => {
      bodies.push(body);
      return { ok: true, status: 200, data: { id: "a1", status: "SUBMITTED" } };
    };

    const { result } = renderHook(() => useMixedPractice());

    await act(async () => result.current.toggle("t1"));
    await act(async () => result.current.start(submitEvent));
    assert.equal(bodies.length, 0);

    for (let i = 2; i <= 11; i += 1) {
      await act(async () => result.current.toggle(`t${i}`));
    }
    assert.equal(result.current.topicIds.length, 10);

    await act(async () => result.current.toggle("t1"));
    assert.equal(result.current.topicIds.includes("t1"), false);

    await act(async () => result.current.start(submitEvent));
    assert.deepEqual(bodies[0], {
      source: {
        type: "MIXED_GRAMMAR",
        topicIds: ["t2", "t3", "t4", "t5", "t6", "t7", "t8", "t9", "t10"],
      },
      questionCount: 10,
      mode: "PRACTICE",
    });
    assert.equal(paths[0], "/learn/results?view=grammar&attempt=a1");
  });
});
