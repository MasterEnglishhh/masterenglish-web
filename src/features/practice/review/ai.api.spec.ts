import { test, vi } from "vitest";
import assert from "node:assert/strict";
import {
  AI_POLL_DELAYS_MS,
  explainQuestion,
  fetchAiStatus,
  idempotencyKeyFor,
  isTutorResult,
  pollAiRequest,
  sendAiFeedback,
} from "./ai.api";

const ATTEMPT = "e5000000-0120-4000-8000-000000000001";
const SNAPSHOT = "e5000000-0121-4000-8000-000000000001";
const REQ = "e5000000-0122-4000-8000-000000000001";
const ANSWER = {
  summary: "Tóm tắt",
  mistakeAnalysis: "Bạn chọn lựa chọn sai vì thiếu chủ ngữ.",
  correctAnswerReason: "Đáp án đúng vì khớp thì của câu.",
  learningTip: "Đọc lại quy tắc thì hiện tại.",
  limitations: [],
  optionAnalysis: [{ label: "A", reason: "Sai thì." }],
  keyConcepts: [
    { name: "Thì hiện tại", explanation: "Diễn tả thói quen.", example: null },
  ],
  evidenceReferences: [{ materialKey: "m1", anchor: null }],
  verifiedCorrectOptionLabel: "B",
};
const body = {
  attemptId: ATTEMPT,
  snapshotId: SNAPSHOT,
  intent: "EXPLAIN_MISTAKE" as const,
  language: "vi" as const,
};

function json(payload: unknown, status = 200) {
  return new Response(payload === null ? null : JSON.stringify(payload), {
    status,
  });
}
const csrf = () => json({ headerName: "X-XSRF-TOKEN", token: "csrf-ok" }, 200);

test("explainQuestion gửi đúng bốn field và header Idempotency-Key", async () => {
  const original = globalThis.fetch;
  const seen: {
    url: string;
    method: string;
    body: unknown;
    key: string | null;
  }[] = [];
  globalThis.fetch = vi.fn(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/auth/csrf")) return csrf();
      seen.push({
        url,
        method: init?.method ?? "GET",
        body: JSON.parse(String(init?.body)),
        key: new Headers(init?.headers).get("Idempotency-Key"),
      });
      return json({
        id: REQ,
        status: "SUCCEEDED",
        answer: ANSWER,
        errorCode: null,
        relatedLessons: [],
        relatedDecks: [],
      });
    }
  );
  try {
    const key = idempotencyKeyFor(body);
    assert.equal((await explainQuestion(body, key)).ok, true);
    assert.deepEqual(seen, [
      { url: "/api/v1/ai/explain-question", method: "POST", body, key },
    ]);
  } finally {
    globalThis.fetch = original;
  }
});

test("idempotencyKeyFor giữ nguyên khi thử lại cùng câu và cùng intent, đổi khi đổi intent", () => {
  const first = idempotencyKeyFor(body);
  assert.equal(idempotencyKeyFor({ ...body }), first);
  assert.notEqual(
    idempotencyKeyFor({ ...body, intent: "EXPLAIN_OPTIONS" }),
    first
  );
});

test("TC-051: idempotencyKeyFor should rotate key after a failed/429 AI request instead of pinning failed key", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("/auth/csrf")) return csrf();
    return json(
      {
        id: REQ,
        status: "FAILED",
        answer: null,
        errorCode: "AI_PROVIDER_RATE_LIMITED",
        relatedLessons: [],
        relatedDecks: [],
      },
      200
    );
  });
  try {
    const firstKey = idempotencyKeyFor(body);
    const res = await explainQuestion(body, firstKey);
    assert.equal(res.ok, true);
    assert.notEqual(idempotencyKeyFor(body), firstKey);
  } finally {
    globalThis.fetch = original;
  }
});

test("isTutorResult từ chối SUCCEEDED không có answer và chấp nhận khi đủ answer", () => {
  assert.equal(
    isTutorResult({
      id: REQ,
      status: "SUCCEEDED",
      answer: null,
      errorCode: null,
      relatedLessons: [],
      relatedDecks: [],
    }),
    false
  );
  assert.equal(
    isTutorResult({
      id: REQ,
      status: "SUCCEEDED",
      answer: ANSWER,
      errorCode: null,
      relatedLessons: [],
      relatedDecks: [],
    }),
    true
  );
  assert.equal(
    isTutorResult({
      id: REQ,
      status: "FAILED",
      answer: null,
      errorCode: "AI_PROVIDER_TIMEOUT",
      relatedLessons: [],
      relatedDecks: [],
    }),
    true
  );
  assert.equal(
    isTutorResult({
      id: REQ,
      status: "FAILED",
      answer: null,
      errorCode: "AI_PROVIDER_RATE_LIMITED",
      relatedLessons: [],
      relatedDecks: [],
    }),
    true
  );
});

test("AI_POLL_DELAYS_MS là 1, 2, 4, 8, 15 giây", () => {
  assert.deepEqual(AI_POLL_DELAYS_MS, [1000, 2000, 4000, 8000, 15000]);
});

test("pollAiRequest trả kết quả khi 200 đến sau các lần 202", async () => {
  const original = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
    if (String(input).includes("/auth/csrf")) return csrf();
    calls++;
    return calls < 2
      ? json(
          {
            id: REQ,
            status: "PROCESSING",
            answer: null,
            errorCode: null,
            relatedLessons: [],
            relatedDecks: [],
          },
          202
        )
      : json({
          id: REQ,
          status: "SUCCEEDED",
          answer: ANSWER,
          errorCode: null,
          relatedLessons: [],
          relatedDecks: [],
        });
  });
  try {
    const outcome = await pollAiRequest(
      REQ,
      new AbortController().signal,
      [0, 0, 0]
    );
    assert.ok(outcome?.ok);
    if (outcome?.ok) assert.equal(outcome.data.status, "SUCCEEDED");
    assert.equal(calls, 2);
  } finally {
    globalThis.fetch = original;
  }
});

test("pollAiRequest trả null khi hết lượt chờ mà vẫn 202", async () => {
  const original = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
    if (String(input).includes("/auth/csrf")) return csrf();
    calls++;
    return json(
      {
        id: REQ,
        status: "PROCESSING",
        answer: null,
        errorCode: null,
        relatedLessons: [],
        relatedDecks: [],
      },
      202
    );
  });
  try {
    assert.equal(
      await pollAiRequest(REQ, new AbortController().signal, [0, 0, 0]),
      null
    );
    assert.equal(calls, 3);
  } finally {
    globalThis.fetch = original;
  }
});

test("sendAiFeedback gửi requestId và helpful, nhận 204", async () => {
  const original = globalThis.fetch;
  const seen: { url: string; method: string; body: unknown }[] = [];
  globalThis.fetch = vi.fn(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input).includes("/auth/csrf")) return csrf();
      seen.push({
        url: String(input),
        method: init?.method ?? "GET",
        body: JSON.parse(String(init?.body)),
      });
      return json(null, 204);
    }
  );
  try {
    assert.equal(
      (await sendAiFeedback({ requestId: REQ, helpful: true })).ok,
      true
    );
    assert.deepEqual(seen, [
      {
        url: "/api/v1/ai/feedback",
        method: "POST",
        body: { requestId: REQ, helpful: true },
      },
    ]);
  } finally {
    globalThis.fetch = original;
  }
});

test("fetchAiStatus chấp nhận đúng hình dạng và từ chối khi enabled không phải boolean", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = vi.fn(async () =>
    json({ enabled: false, remainingRequests: 0, dailyRequestLimit: 5 })
  );
  try {
    assert.equal((await fetchAiStatus()).ok, true);
    globalThis.fetch = vi.fn(async () =>
      json({ enabled: "no", remainingRequests: 0, dailyRequestLimit: 5 })
    );
    assert.equal((await fetchAiStatus()).ok, false);
  } finally {
    globalThis.fetch = original;
  }
});
