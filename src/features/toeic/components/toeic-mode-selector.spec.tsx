import assert from "node:assert/strict";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PracticeSetDetail } from "@/features/practice";
import { ToeicModeSelector } from "./toeic-mode-selector";

const startMock = vi.fn(async () => {});
const resetMock = vi.fn();

vi.mock("@/features/practice", () => ({
  useStartAttempt: () => ({
    start: startMock,
    reset: resetMock,
    pending: false,
    hasRetry: false,
    failure: null,
  }),
}));

const sampleSet: PracticeSetDetail = {
  id: "a1000000-0000-4000-8000-000000000001",
  title: "TOEIC Full Practice 01",
  description: null,
  category: "TOEIC",
  partNumber: null,
  difficulty: "MEDIUM",
  selectionMode: "FIXED",
  questionCount: 200,
  timeLimitSeconds: 7200,
  groupCount: 10,
  partBreakdown: [
    {
      partNumber: 5,
      section: "READING",
      title: "Incomplete Sentences",
      description: "",
      questionCount: 30,
      groupCount: 0,
    },
    {
      partNumber: 1,
      section: "LISTENING",
      title: "Photographs",
      description: "",
      questionCount: 6,
      groupCount: 0,
    },
  ],
};

describe("ToeicModeSelector", () => {
  beforeEach(() => {
    startMock.mockClear();
    resetMock.mockClear();
  });

  it("switches between Radix tabs and sends sorted selected parts on PRACTICE start", async () => {
    const user = userEvent.setup();
    render(
      <ToeicModeSelector
        setId={sampleSet.id}
        data={sampleSet}
        availability={null}
        blocked={false}
      />
    );

    await user.click(screen.getByRole("button", { name: "LUYỆN TẬP" }));
    assert.deepEqual(startMock.mock.calls[0], [
      {
        source: {
          type: "PRACTICE_SET",
          practiceSetId: sampleSet.id,
          partNumbers: [1, 5],
        },
        mode: "PRACTICE",
        timeLimitSeconds: null,
      },
    ]);

    await user.click(screen.getByRole("button", { name: "Bỏ chọn" }));
    expect(screen.getByRole("button", { name: "LUYỆN TẬP" })).toBeDisabled();

    await user.click(screen.getByRole("tab", { name: "Làm full test" }));
    await user.click(screen.getByRole("button", { name: "BẮT ĐẦU THI" }));
    assert.deepEqual(startMock.mock.calls[1], [
      {
        source: {
          type: "PRACTICE_SET",
          practiceSetId: sampleSet.id,
        },
        mode: "EXAM",
      },
    ]);
  });
});
