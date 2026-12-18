import assert from "node:assert/strict";
import { act, renderHook } from "@testing-library/react";
import type { FormEvent } from "react";
import { describe, it } from "vitest";
import type { LearningGoal } from "../goal.api";
import { useGoalForm } from "./use-goal-form";
import type { LearningGoalInput } from "./use-learning-goal";

const submitEvent = {
  preventDefault() {},
} as unknown as FormEvent<HTMLFormElement>;

function setup(
  goal: LearningGoal | null,
  onSave: (input: LearningGoalInput) => Promise<boolean>
) {
  return renderHook(() => useGoalForm(goal, onSave));
}

describe("useGoalForm", () => {
  it("starts from the saved goal, or from sensible defaults when there is none", () => {
    const saved = setup(
      { targetScore: 750, dailyMinutes: 45, targetDate: "2099-01-01" },
      async () => true
    );
    const empty = setup(null, async () => true);

    assert.deepEqual(
      [
        saved.result.current.targetScore,
        saved.result.current.dailyMinutes,
        saved.result.current.targetDate,
      ],
      [750, 45, "2099-01-01"]
    );
    assert.deepEqual(
      [
        empty.result.current.targetScore,
        empty.result.current.dailyMinutes,
        empty.result.current.targetDate,
      ],
      [650, 30, ""]
    );
  });

  it("an invalid goal shows field errors and is not sent", async () => {
    let sent = 0;
    const { result } = setup(null, async () => {
      sent += 1;
      return true;
    });
    await act(async () => result.current.setTargetScore(5));
    await act(async () => result.current.submit(submitEvent));
    assert.ok(
      result.current.errors.targetScore,
      "the score gets an error message"
    );
    assert.equal(sent, 0);
  });

  it("a valid goal is sent once and clears earlier errors", async () => {
    const sent: LearningGoalInput[] = [];
    const { result } = setup(null, async (input) => {
      sent.push(input);
      return true;
    });
    await act(async () => result.current.setTargetScore(5));
    await act(async () => result.current.submit(submitEvent));
    assert.ok(result.current.errors.targetScore);

    await act(async () => result.current.setTargetScore(800));
    await act(async () => result.current.submit(submitEvent));
    assert.deepEqual(result.current.errors, {});
    assert.equal(sent.length, 1);
    assert.equal(sent[0].targetScore, 800);
    assert.equal(sent[0].dailyMinutes, 30);
  });
});
