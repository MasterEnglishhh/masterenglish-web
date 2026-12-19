import { describe, it } from "vitest";
import assert from "node:assert/strict";
import {
  buildExamUnits,
  buildPartSummaries,
  findUnitIndexForQuestion,
} from "./exam-units";
import type { PracticeGroup, Question } from "./practice.model";

function makeQuestion(
  id: string,
  displayNumber: number,
  partNumber: number | null,
  groupSnapshotId: string | null = null
): Question {
  return {
    snapshotId: id,
    ordinal: displayNumber,
    displayNumber,
    partNumber,
    groupSnapshotId,
    questionKind: "MCQ",
    optionDisplay: "TEXT",
    prompt: `Question ${displayNumber}`,
    blankKey: null,
    insertSentence: null,
    materials: [],
    refs: [],
    options: [
      { optionId: `${id}-a`, label: "A", body: "Option A" },
      { optionId: `${id}-b`, label: "B", body: "Option B" },
    ],
  };
}

function makeGroup(
  id: string,
  partNumber: number,
  ordinal: number
): PracticeGroup {
  return {
    groupSnapshotId: id,
    partNumber,
    ordinal,
    groupType: "CONVERSATION",
    title: `Part ${partNumber} Group ${ordinal}`,
    speakerCount: null,
    materials: [],
  };
}

describe("exam-units", () => {
  it("groups Part 3/6/7 questions into single split-pane units while keeping Part 1/5 standalone", () => {
    const g3 = makeGroup("g-p3-1", 3, 1);
    const questions = [
      makeQuestion("q1", 1, 1, null),
      makeQuestion("q2", 2, 3, "g-p3-1"),
      makeQuestion("q3", 3, 3, "g-p3-1"),
      makeQuestion("q4", 4, 5, null),
    ];

    const units = buildExamUnits([g3], questions);
    assert.equal(units.length, 3);
    assert.equal(units[0].questions.length, 1);
    assert.equal(units[1].group?.groupSnapshotId, "g-p3-1");
    assert.deepEqual(
      units[1].questions.map((q) => q.snapshotId),
      ["q2", "q3"]
    );
    assert.equal(findUnitIndexForQuestion(units, "q3"), 1);
    assert.equal(findUnitIndexForQuestion(units, "missing"), -1);
  });

  it("summarizes answered counts and first unit index per Part in ascending order", () => {
    const g3 = makeGroup("g-p3-1", 3, 1);
    const questions = [
      makeQuestion("q1", 1, 1, null),
      makeQuestion("q2", 2, 3, "g-p3-1"),
      makeQuestion("q3", 3, 3, "g-p3-1"),
    ];
    const units = buildExamUnits([g3], questions);
    const summaries = buildPartSummaries(units, {
      q1: "q1-a",
      q2: "q2-b",
      q3: null,
    });

    assert.deepEqual(
      summaries.map((s) => ({
        partNumber: s.partNumber,
        answered: s.answered,
        total: s.total,
        firstUnitIndex: s.firstUnitIndex,
      })),
      [
        { partNumber: 1, answered: 1, total: 1, firstUnitIndex: 0 },
        { partNumber: 3, answered: 1, total: 2, firstUnitIndex: 1 },
      ]
    );
  });
});
