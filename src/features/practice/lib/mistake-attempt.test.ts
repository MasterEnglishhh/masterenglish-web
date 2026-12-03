import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { isActiveAttempt, startAttempt } from "./practice-client.ts";

const ID = "10000000-0000-4000-8000-000000000001";
const uuid = (n: number) =>
  `10000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

test("isActiveAttempt nhận lượt luyện có source MISTAKES", () => {
  assert.equal(
    isActiveAttempt({
      id: ID,
      category: "TOEIC",
      attemptMode: "PRACTICE",
      status: "IN_PROGRESS",
      source: {
        type: "MISTAKES",
        practiceSetId: null,
        topicIds: [],
        mistakeIds: [ID],
      },
      totalCount: 0,
      startedAt: "2026-12-01T00:00:00Z",
      lastActiveAt: "2026-12-01T00:00:00Z",
      deadlineAt: null,
      groups: [],
      questions: [],
      savedAnswers: {},
    }),
    true
  );
});

test("startAttempt MISTAKES chỉ gửi khi có 1 đến 100 UUID khác nhau và không có questionCount", async () => {
  const original = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = mock.fn(async () => {
    calls++;
    return new Response("{}", { status: 400 });
  });
  try {
    const key = uuid(999);
    const tooMany = Array.from({ length: 101 }, (_, i) => uuid(i + 1));
    assert.equal(
      (
        await startAttempt(
          { source: { type: "MISTAKES", mistakeIds: tooMany } },
          key
        )
      ).ok,
      false
    );
    assert.equal(
      (
        await startAttempt(
          { source: { type: "MISTAKES", mistakeIds: [uuid(1), uuid(1)] } },
          key
        )
      ).ok,
      false
    );
    assert.equal(
      (
        await startAttempt(
          {
            source: { type: "MISTAKES", mistakeIds: [uuid(1)] },
            questionCount: 5,
          },
          key
        )
      ).ok,
      false
    );
    assert.equal(calls, 0);

    await startAttempt(
      { source: { type: "MISTAKES", mistakeIds: [uuid(1), uuid(2)] } },
      key
    );
    assert.equal(calls, 1);
  } finally {
    globalThis.fetch = original;
  }
});
