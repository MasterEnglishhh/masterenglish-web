import { test } from "vitest";
import assert from "node:assert/strict";
import {
  fetchAttempt,
  fetchHistory,
  fetchPracticeSets,
  isActiveAttempt,
  isAttemptResult,
  startAttempt,
} from "./practice.api";
const id = "10000000-0000-4000-8000-000000000001";
const option = "10000000-0000-4000-8000-000000000002";
const active = {
  id,
  category: "TOEIC",
  attemptMode: "PRACTICE",
  status: "IN_PROGRESS",
  source: { type: "PRACTICE_SET", practiceSetId: id, topicIds: [] },
  totalCount: 1,
  startedAt: "2026-11-28T00:00:00Z",
  lastActiveAt: "2026-11-28T00:00:00Z",
  deadlineAt: null,
  groups: [],
  questions: [
    {
      snapshotId: id,
      ordinal: 1,
      displayNumber: 1,
      groupSnapshotId: null,
      partNumber: 1,
      questionKind: "STANDARD",
      optionDisplay: "LABEL_ONLY",
      prompt: null,
      blankKey: null,
      insertSentence: null,
      refs: [],
      materials: [],
      options: [{ optionId: option, label: "A", body: null }],
    },
  ],
  savedAnswers: { [id]: { selectedOptionId: null, version: 0 } },
};
test("active contract rejects review fields and foreign media paths before rendering", () => {
  assert.equal(isActiveAttempt(active), true);
  assert.equal(
    isActiveAttempt({
      ...active,
      questions: [
        { ...active.questions[0], review: { correctOptionId: option } },
      ],
    }),
    false
  );
  assert.equal(
    isActiveAttempt({
      ...active,
      questions: [
        {
          ...active.questions[0],
          materials: [
            {
              materialKey: "audio",
              materialType: "AUDIO",
              position: 1,
              mediaUrl: "https://other.test/audio",
              body: {},
            },
          ],
        },
      ],
    }),
    false
  );
  assert.equal(isActiveAttempt({ ...active, savedAnswers: {} }), false);
  assert.equal(isAttemptResult(active), false);
});
test("invalid attempt IDs and invalid start sources never reach transport", async () => {
  const original = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => {
    calls++;
    return Response.json({});
  };
  try {
    assert.equal((await fetchAttempt("../../users/me")).ok, false);
    assert.equal(
      (
        await startAttempt(
          {
            source: { type: "PRACTICE_SET", practiceSetId: id },
            questionCount: 10,
          },
          id
        )
      ).ok,
      false
    );
    assert.equal(calls, 0);
  } finally {
    globalThis.fetch = original;
  }
});
test("catalog sends encoded API filters and zero-based pagination", async () => {
  const original = globalThis.fetch;
  let path = "";
  globalThis.fetch = async (url) => {
    path = String(url);
    return Response.json({
      items: [],
      page: 2,
      size: 12,
      totalPages: 0,
      totalItems: 0,
      hasNext: false,
    });
  };
  try {
    assert.equal(
      (
        await fetchPracticeSets({
          q: "email & memo",
          partNumber: "7",
          difficulty: "HARD",
          page: 2,
        })
      ).ok,
      true
    );
    const query = new URL(path, "http://local.test").searchParams;
    assert.equal(query.get("category"), "TOEIC");
    assert.equal(query.get("q"), "email & memo");
    assert.equal(query.get("page"), "2");
  } finally {
    globalThis.fetch = original;
  }
});

test("structured materials reject malformed nodes instead of rendering incomplete question content", () => {
  const question = active.questions[0];
  const material = {
    materialKey: "passage",
    materialType: "RICH_TEXT",
    position: 1,
    mediaUrl: null,
    body: {
      document_kind: "EMAIL",
      blocks: [
        { type: "paragraph", inlines: [{ type: "blank", blank_key: "b1" }] },
      ],
    },
  };
  assert.equal(
    isActiveAttempt({
      ...active,
      questions: [{ ...question, materials: [material] }],
    }),
    true
  );
  assert.equal(
    isActiveAttempt({
      ...active,
      questions: [
        {
          ...question,
          materials: [
            {
              ...material,
              body: { blocks: [{ type: "html", html: "<b>answer</b>" }] },
            },
          ],
        },
      ],
    }),
    false
  );
});

test("TOEIC PRACTICE_SET supports partNumbers, timeLimitSeconds, and EXAM mode rules", async () => {
  const original = globalThis.fetch;
  const requests: { url: string; body: unknown; key: string | null }[] = [];
  globalThis.fetch = async (url, init) => {
    if (String(url) === "/api/v1/auth/csrf") {
      return Response.json({ headerName: "X-XSRF-TOKEN", token: "csrf-token" });
    }
    const headers = new Headers(init?.headers);
    requests.push({
      url: String(url),
      body: init?.body ? JSON.parse(String(init.body)) : null,
      key: headers.get("Idempotency-Key"),
    });
    return Response.json({ ...active, attemptMode: "EXAM" });
  };
  try {
    // Reject partNumbers with EXAM
    assert.equal(
      (
        await startAttempt(
          {
            source: {
              type: "PRACTICE_SET",
              practiceSetId: id,
              partNumbers: [1, 5],
            },
            mode: "EXAM",
          },
          id
        )
      ).ok,
      false
    );
    // Reject non-null timeLimitSeconds with EXAM
    assert.equal(
      (
        await startAttempt(
          {
            source: { type: "PRACTICE_SET", practiceSetId: id },
            mode: "EXAM",
            timeLimitSeconds: 600,
          },
          id
        )
      ).ok,
      false
    );
    // Reject invalid partNumbers (empty, duplicate, out-of-range, non-int)
    for (const partNumbers of [[], [1, 1], [0], [8], [1.5]]) {
      assert.equal(
        (
          await startAttempt(
            {
              source: { type: "PRACTICE_SET", practiceSetId: id, partNumbers },
              mode: "PRACTICE",
            },
            id
          )
        ).ok,
        false
      );
    }
    // Reject invalid timeLimitSeconds (< 60, > 14400, non-int)
    for (const timeLimitSeconds of [59, 14401, 60.5]) {
      assert.equal(
        (
          await startAttempt(
            {
              source: { type: "PRACTICE_SET", practiceSetId: id },
              mode: "PRACTICE",
              timeLimitSeconds,
            },
            id
          )
        ).ok,
        false
      );
    }
    assert.equal(requests.length, 0);

    // Valid PRACTICE with partNumbers and timeLimitSeconds
    const practiceOutcome = await startAttempt(
      {
        source: {
          type: "PRACTICE_SET",
          practiceSetId: id,
          partNumbers: [1, 5, 7],
        },
        mode: "PRACTICE",
        timeLimitSeconds: 1800,
      },
      id
    );
    assert.equal(practiceOutcome.ok, true);

    // Valid PRACTICE with untimed null
    const untimedOutcome = await startAttempt(
      {
        source: { type: "PRACTICE_SET", practiceSetId: id, partNumbers: [2] },
        mode: "PRACTICE",
        timeLimitSeconds: null,
      },
      id
    );
    assert.equal(untimedOutcome.ok, true);

    // Valid EXAM mode without partNumbers
    const examOutcome = await startAttempt(
      {
        source: { type: "PRACTICE_SET", practiceSetId: id },
        mode: "EXAM",
      },
      id
    );
    assert.equal(examOutcome.ok, true);
    if (examOutcome.ok) {
      assert.equal(examOutcome.data.attemptMode, "EXAM");
    }
    assert.equal(requests.length, 3);
    assert.deepEqual(requests[0].body, {
      source: {
        type: "PRACTICE_SET",
        practiceSetId: id,
        partNumbers: [1, 5, 7],
      },
      mode: "PRACTICE",
      timeLimitSeconds: 1800,
    });
    assert.deepEqual(requests[2].body, {
      source: { type: "PRACTICE_SET", practiceSetId: id },
      mode: "EXAM",
    });
  } finally {
    globalThis.fetch = original;
  }
});

test("isActiveAttempt accepts EXAM attemptMode and fetchHistory supports sourceSetId and optional TOEIC fields", async () => {
  assert.equal(isActiveAttempt({ ...active, attemptMode: "EXAM" }), true);

  const original = globalThis.fetch;
  const urls: string[] = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    return Response.json({
      items: [
        {
          id,
          category: "TOEIC",
          sourceType: "PRACTICE_SET",
          sourceSetId: id,
          topicIds: [],
          status: "SUBMITTED",
          totalCount: 200,
          correctCount: 165,
          score: 83,
          startedAt: "2026-12-01T10:00:00Z",
          submittedAt: "2026-12-01T12:00:00Z",
          attemptMode: "EXAM",
          partNumbers: [1, 2, 3, 4, 5, 6, 7],
          listeningCorrect: 85,
          readingCorrect: 80,
          durationSeconds: 7100,
        },
      ],
      page: 0,
      size: 12,
      totalItems: 1,
      totalPages: 1,
      hasNext: false,
    });
  };
  try {
    // Reject invalid sourceSetId without transport
    assert.equal(
      (await fetchHistory({ sourceSetId: "not-a-uuid", page: 0 })).ok,
      false
    );
    assert.equal(urls.length, 0);

    const res = await fetchHistory({ sourceSetId: id, page: 0 });
    assert.equal(res.ok, true);
    assert.equal(urls.length, 1);
    const params = new URL(urls[0], "http://local.test").searchParams;
    assert.equal(params.get("sourceSetId"), id);
    assert.equal(params.get("page"), "0");
    if (res.ok) {
      assert.equal(res.data.items[0].attemptMode, "EXAM");
      assert.deepEqual(res.data.items[0].partNumbers, [1, 2, 3, 4, 5, 6, 7]);
      assert.equal(res.data.items[0].listeningCorrect, 85);
      assert.equal(res.data.items[0].readingCorrect, 80);
      assert.equal(res.data.items[0].durationSeconds, 7100);
    }
  } finally {
    globalThis.fetch = original;
  }
});
