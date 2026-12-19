import assert from "node:assert/strict";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, it, vi } from "vitest";
import type { ApiResult } from "@/lib/http/result";
import type { LearningGoal } from "../goal.api";
import { useLearningGoal, type LearningGoalInput } from "./use-learning-goal";

const savedGoal: LearningGoal = {
  targetScore: 750,
  dailyMinutes: 45,
  targetDate: "2027-06-30",
  updatedAt: "2026-11-11T18:10:21Z",
};
const input: LearningGoalInput = {
  targetScore: 750,
  dailyMinutes: 45,
  targetDate: "2027-06-30",
};
const failure = <T>(message: string, status = 500): ApiResult<T> => ({
  ok: false,
  error: {
    code: status >= 500 ? "SERVER_ERROR" : "VALIDATION_ERROR",
    message,
    status,
    retryable: status >= 500,
  },
});

let fetchHandler: () => Promise<ApiResult<LearningGoal | null>>;
let updateHandler: (
  body: LearningGoalInput
) => Promise<ApiResult<LearningGoal>>;

vi.mock("../goal.api", () => ({
  fetchLearningGoal: () => fetchHandler(),
  updateLearningGoal: (body: LearningGoalInput) => updateHandler(body),
}));

describe("useLearningGoal", () => {
  beforeEach(() => {
    fetchHandler = async () => ({ ok: true, data: null });
    updateHandler = async () => ({ ok: true, data: savedGoal });
  });

  it("a failed load is an error with retry, never the 'no goal yet' empty state", async () => {
    let calls = 0;
    fetchHandler = async () =>
      ++calls === 1
        ? failure("Dịch vụ đang gián đoạn. Vui lòng thử lại sau.")
        : { ok: true, data: savedGoal };

    const { result } = renderHook(() => useLearningGoal());
    await waitFor(() => assert.equal(result.current.isLoading, false));
    assert.equal(result.current.goal, null);
    assert.match(result.current.loadError ?? "", /gián đoạn/);

    await act(async () => result.current.refreshGoal());
    await waitFor(() => assert.equal(result.current.isLoading, false));
    assert.equal(result.current.loadError, null);
    assert.deepEqual(result.current.goal, savedGoal);
    assert.equal(calls, 2);
  });

  it("no goal yet (404 mapped to null) is an empty state, not an error", async () => {
    const { result } = renderHook(() => useLearningGoal());
    await waitFor(() => assert.equal(result.current.isLoading, false));
    assert.equal(result.current.goal, null);
    assert.equal(result.current.loadError, null);
  });

  it("a rejected save keeps the dialog open and shows the server's reason", async () => {
    updateHandler = async () =>
      failure("Ngày mục tiêu phải từ hôm nay trở đi.", 400);

    const { result } = renderHook(() => useLearningGoal());
    await waitFor(() => assert.equal(result.current.isLoading, false));

    act(() => result.current.openModal());
    let ok!: boolean;
    await act(async () => {
      ok = await result.current.saveGoal(input);
    });
    assert.equal(ok, false);
    assert.equal(result.current.isModalOpen, true);
    assert.equal(
      result.current.saveError,
      "Ngày mục tiêu phải từ hôm nay trở đi."
    );
    assert.equal(result.current.goal, null);

    act(() => result.current.closeModal());
    assert.equal(result.current.saveError, null);
    assert.equal(result.current.isModalOpen, false);
  });

  it("a successful save stores the server's goal and closes the dialog", async () => {
    const sent: LearningGoalInput[] = [];
    updateHandler = async (body) => {
      sent.push(body);
      return { ok: true, data: savedGoal };
    };

    const { result } = renderHook(() => useLearningGoal());
    await waitFor(() => assert.equal(result.current.isLoading, false));

    act(() => result.current.openModal());
    let ok!: boolean;
    await act(async () => {
      ok = await result.current.saveGoal(input);
    });
    assert.equal(ok, true);
    assert.deepEqual(sent, [input]);
    assert.deepEqual(result.current.goal, savedGoal);
    assert.equal(result.current.isModalOpen, false);
    assert.equal(result.current.saveError, null);
  });

  it("a second submit while the first is in flight is ignored", async () => {
    let release!: () => void;
    let sends = 0;
    updateHandler = () => {
      sends += 1;
      return new Promise((resolve) => {
        release = () => resolve({ ok: true, data: savedGoal });
      });
    };

    const { result } = renderHook(() => useLearningGoal());
    await waitFor(() => assert.equal(result.current.isLoading, false));

    let first!: Promise<boolean>;
    let second!: Promise<boolean>;
    await act(async () => {
      first = result.current.saveGoal(input);
      second = result.current.saveGoal(input);
      release();
      await Promise.all([first, second]);
    });
    assert.equal(sends, 1, "the goal must be sent once");
    assert.equal(await second, false);
    assert.equal(await first, true);
  });
});
