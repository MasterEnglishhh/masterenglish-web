import { test } from "vitest";
import assert from "node:assert/strict";
import { mistakeRetryInput, type MistakeItem } from "./mistakes.api";

const SOURCE_ATTEMPT = "e5000000-0070-4000-8000-000000000001";
const uuid = (n: number) =>
  `e5000000-0100-4000-8000-${String(n).padStart(12, "0")}`;

function mistake(n: number, over: Partial<MistakeItem> = {}): MistakeItem {
  return {
    id: uuid(n),
    questionId: uuid(n),
    category: "TOEIC",
    partNumber: 5,
    topicIds: [],
    displayNumber: n,
    prompt: null,
    status: "OPEN",
    wrongCount: 1,
    consecutiveCorrectCount: 0,
    sourceAttemptId: SOURCE_ATTEMPT,
    sourceSnapshotId: SOURCE_ATTEMPT,
    lastWrongAt: "2026-12-01T00:00:00Z",
    lastEvaluatedAt: null,
    resolvedAt: null,
    canPractice: true,
    unavailableReason: null,
    ...over,
  };
}

test("mistakeRetryInput lấy tối đa 100 id đầu và không có questionCount, mode", () => {
  const items = Array.from({ length: 101 }, (_, i) => mistake(i + 1));
  assert.deepEqual(mistakeRetryInput(items, "TOEIC"), {
    source: {
      type: "MISTAKES",
      mistakeIds: items.slice(0, 100).map((m) => m.id),
    },
  });
});

test("mistakeRetryInput chỉ lấy đúng phân hệ, bỏ câu RESOLVED và câu không luyện được", () => {
  const items = [
    mistake(1, { category: "GRAMMAR" }),
    mistake(2, { status: "RESOLVED" }),
    mistake(3, { canPractice: false, unavailableReason: "Câu đã bị gỡ" }),
    mistake(4),
  ];
  assert.deepEqual(mistakeRetryInput(items, "TOEIC"), {
    source: { type: "MISTAKES", mistakeIds: [uuid(4)] },
  });
});

test("mistakeRetryInput trả null khi không còn câu nào để luyện lại", () => {
  assert.equal(
    mistakeRetryInput([mistake(1, { status: "RESOLVED" })], "TOEIC"),
    null
  );
  assert.equal(mistakeRetryInput([], "TOEIC"), null);
});
