import test from "node:test";
import assert from "node:assert/strict";
import { act, loadHook, mountHook } from "./helpers/load-hook.mjs";

test("study heartbeat is serialized and stops after a conflict", async () => {
  const original = {
    setInterval: globalThis.setInterval,
    clearInterval: globalThis.clearInterval,
    document: globalThis.document,
  };
  let tick;
  const calls = [];
  let release;
  globalThis.setInterval = (fn) => {
    tick = fn;
    return 1;
  };
  globalThis.clearInterval = () => {};
  globalThis.document = {
    visibilityState: "visible",
    hasFocus: () => true,
    addEventListener() {},
    removeEventListener() {},
  };
  const useStudySession = loadHook(
    "src/features/learning/hooks/use-study-session.ts",
    "useStudySession",
    {
      startStudySession: async () => ({
        ok: true,
        data: { sessionId: "s", creditToken: "t", version: 0 },
      }),
      heartbeatStudySession: async (_id, input) => {
        calls.push(input);
        return new Promise((resolve) => {
          release = resolve;
        });
      },
      closeStudySession: async () => ({ ok: true, data: {} }),
    }
  );
  const fixture = await mountHook(
    () => useStudySession("LESSON", "10000000-0000-0000-0000-000000000001"),
    {}
  );
  try {
    await act(async () => {
      tick();
      tick();
    });
    assert.equal(calls.length, 1);
    assert.equal(calls[0].version, 0);
    await act(async () => release({ ok: false, status: 409 }));
    await act(async () => tick());
    assert.equal(calls.length, 1);
    assert.ok(fixture.current().warning);
  } finally {
    await fixture.close();
    Object.assign(globalThis, original);
  }
});

test("study tracking starts when an initially hidden lesson becomes visible", async () => {
  const originalDocument = globalThis.document;
  const listeners = new Map();
  let starts = 0;
  let closes = 0;
  globalThis.document = {
    visibilityState: "hidden",
    hasFocus: () => true,
    addEventListener(name, fn) {
      listeners.set(name, fn);
    },
    removeEventListener(name, fn) {
      if (listeners.get(name) === fn) listeners.delete(name);
    },
  };
  const useStudySession = loadHook(
    "src/features/learning/hooks/use-study-session.ts",
    "useStudySession",
    {
      startStudySession: async () => {
        starts++;
        return {
          ok: true,
          data: { sessionId: "s", creditToken: "t", version: 0 },
        };
      },
      heartbeatStudySession: async () => ({ ok: false, status: 409 }),
      closeStudySession: async () => {
        closes++;
        return { ok: true, data: {} };
      },
    }
  );
  const fixture = await mountHook(
    () => useStudySession("LESSON", "10000000-0000-0000-0000-000000000001"),
    {}
  );
  try {
    assert.equal(starts, 0);
    globalThis.document.visibilityState = "visible";
    await act(async () => listeners.get("visibilitychange")?.());
    assert.equal(starts, 1);
    await fixture.close();
    assert.equal(closes, 1);
    assert.equal(listeners.size, 0);
  } finally {
    globalThis.document = originalDocument;
  }
});

test("phiên học flashcard gửi wordSenseId để tính vào phút học", async () => {
  const { loadModule } = await import("./helpers/load-module.mjs");
  const sent = [];
  const { startStudySession } = loadModule(
    "src/features/learning/lib/study-session-client.ts",
    {
      "../../../lib/http/http.ts": {
        requestJson: async (path, options) => {
          sent.push([path, options.body]);
          return { ok: true };
        },
      },
      "../../../lib/http/api-validation.ts": {
        isRecord: () => true,
        isUuid: () => true,
      },
    }
  );
  await startStudySession("FLASHCARD", "10000000-0000-0000-0000-000000000002");
  assert.equal(sent[0][0], "/api/v1/study-sessions");
  assert.equal(sent[0][1].sourceType, "FLASHCARD");
  assert.equal(sent[0][1].wordSenseId, "10000000-0000-0000-0000-000000000002");
  assert.equal("attemptId" in sent[0][1], false);
});

test("màn flashcard ghi một phiên học cho cả lượt, dừng khi xong", async (t) => {
  const React = (await import("react")).default;
  const { create } = await import("react-test-renderer");
  const { loadModule } = await import("./helpers/load-module.mjs");
  const calls = [];
  let state = { currentIndex: 0, isFinished: false };
  const stub = () => null;
  const { FlashcardView } = loadModule(
    "src/features/vocabulary/components/flashcard-view.tsx",
    {
      "@/features/learning": {
        useStudySession: (type, id, enabled) => {
          calls.push([type, id, enabled]);
          return { warning: null, todayActiveMinutes: null };
        },
      },
      "../hooks/use-vocabulary-practice": {
        useVocabularyPractice: ({ cards }) => ({
          ...state,
          totalCards: cards.length,
          currentCard: cards[state.currentIndex] ?? null,
          summary: {},
        }),
      },
      "../hooks/use-flashcard-hotkeys": { useFlashcardHotkeys: () => {} },
      "./flashcard-card": { FlashcardCard: stub },
      "./flashcard-finished": { FlashcardFinished: stub },
      "./pronunciation-player": { PronunciationPlayer: stub },
      "@/components/shared/empty-state": { EmptyState: stub },
    }
  );
  const cards = [{ wordSenseId: "sense-1" }, { wordSenseId: "sense-2" }];
  let renderer;
  await act(async () => {
    renderer = create(React.createElement(FlashcardView, { cards }));
  });
  t.after(() => act(async () => renderer.unmount()));
  state = { currentIndex: 1, isFinished: false };
  await act(async () =>
    renderer.update(React.createElement(FlashcardView, { cards }))
  );
  assert.deepEqual(calls.at(-1), ["FLASHCARD", "sense-1", true]);
  state = { currentIndex: 2, isFinished: true };
  await act(async () =>
    renderer.update(React.createElement(FlashcardView, { cards }))
  );
  assert.equal(calls.at(-1)[2], false);
});
