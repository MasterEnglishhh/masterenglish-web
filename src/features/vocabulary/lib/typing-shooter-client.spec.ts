import { afterEach, test } from "vitest";
import assert from "node:assert/strict";
import {
  completeTypingSession,
  fetchTypingSessionSummary,
  startTypingSession,
} from "./typing-shooter-client";

const originalFetch = globalThis.fetch;
const VALID_UUID = "e5000000-0080-4000-8000-000000000001";

afterEach(() => {
  globalThis.fetch = originalFetch;
});

test("startTypingSession validates JSON response shape", async () => {
  globalThis.fetch = async (input) => {
    const url = typeof input === "string" ? input : input.toString();
    if (url.includes("/api/v1/auth/csrf")) {
      return new Response(
        JSON.stringify({ headerName: "X-XSRF-TOKEN", token: "tok" }),
        {
          status: 200,
        }
      );
    }
    return new Response(
      JSON.stringify({ sessionId: "not-a-uuid", startedAt: "" }),
      {
        status: 200,
      }
    );
  };
  const outcome = await startTypingSession({
    deckId: VALID_UUID,
    mode: "SPEED_STRIKE",
    difficulty: "STANDARD",
  });
  assert.equal(outcome.ok, false);
  if (!outcome.ok) {
    assert.equal(outcome.problem?.code, "INVALID_RESPONSE");
  }
});

test("completeTypingSession rejects invalid sessionId before calling fetch", async () => {
  let called = false;
  globalThis.fetch = async () => {
    called = true;
    return new Response("{}");
  };
  const outcome = await completeTypingSession("bad-id", {
    score: 100,
    wpm: 40,
    accuracy: 95,
    maxCombo: 5,
    waveReached: 1,
    durationMs: 10_000,
    totalKeystrokes: 50,
    correctKeystrokes: 48,
    clearedCount: 8,
    outcomes: [],
    waveHistory: [],
    missedWords: [],
  });
  assert.equal(called, false);
  assert.equal(outcome.ok, false);
  if (!outcome.ok) {
    assert.equal(outcome.status, 400);
  }
});

test("fetchTypingSessionSummary rejects invalid accuracyPct (>100)", async () => {
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({
        bestScore: 100,
        bestWpm: 50,
        avgAccuracy: 150,
        totalSessions: 2,
      }),
      { status: 200 }
    );
  const outcome = await fetchTypingSessionSummary();
  assert.equal(outcome.ok, false);
  if (!outcome.ok) {
    assert.equal(outcome.problem?.code, "INVALID_RESPONSE");
  }
});
