import { test, vi } from "vitest";
import assert from "node:assert/strict";
import { act, renderHook } from "@testing-library/react";
import * as api from "@/features/vocabulary/shared/vocabulary.api";
import { useVocabularyPractice } from "@/features/vocabulary/flashcards/use-vocabulary-practice";
const card = {
  wordSenseId: "sense-1",
  wordId: "word-1",
  wordRevisionId: "revision-1",
  deckId: "deck-1",
  deckRevisionId: "deck-revision-1",
  position: 1,
  lemma: "fixture",
  partOfSpeech: "NOUN",
  cefrLevel: "B1",
  meaningVi: "fixture",
  examples: [],
  progress: null,
};
const success = {
  ok: true,
  data: {
    reviewId: "review-1",
    wordSenseId: "sense-1",
    rating: "GOOD",
    repetitions: 1,
    intervalDays: 1,
    easeFactor: 2.6,
    nextDueAt: "2026-11-06T01:00:00Z",
    progressVersion: 0,
  },
};

function mount(cards, submitReview) {
  vi.spyOn(api, "submitReview").mockImplementation(submitReview);
  return renderHook((list) => useVocabularyPractice({ cards: list }), {
    initialProps: cards,
  });
}
test("selecting a deck after an initially empty list must display its fetched card", async () => {
  const fixture = await mount([], async () => success);
  try {
    await act(async () => fixture.rerender([card]));
    assert.equal(
      fixture.result.current.currentCard?.wordSenseId,
      card.wordSenseId,
      "the hook must consume cards arriving after mount"
    );
  } finally {
    await fixture.unmount();
  }
});

test("restarting must not submit the original null progress after a confirmed review", async () => {
  const requests = [];
  const fixture = await mount([card], async (body) => {
    requests.push(body);
    return success;
  });
  try {
    await act(async () => fixture.result.current.flip());
    await act(async () => fixture.result.current.rate("GOOD"));
    await act(async () => fixture.result.current.restart());
    await act(async () => fixture.result.current.flip());
    await act(async () => fixture.result.current.rate("GOOD"));
    if (requests.length > 1) {
      assert.equal(
        requests[1].expectedProgressVersion,
        0,
        "the confirmed version must replace the original never-studied state"
      );
    }
  } finally {
    await fixture.unmount();
  }
});

test("an uncertain network result must not reuse the key with a different rating", async () => {
  const requests = [];
  const fixture = await mount([card], async (body) => {
    requests.push(body);
    return {
      ok: false,
      error: { code: "NETWORK_ERROR", message: "response lost", status: 0 },
    };
  });
  try {
    await act(async () => fixture.result.current.flip());
    await act(async () => fixture.result.current.rate("GOOD"));
    await act(async () => fixture.result.current.rate("HARD"));
    if (requests.length > 1) {
      assert.deepEqual(
        requests[1],
        requests[0],
        "until the first outcome is reconciled, retry must preserve the entire payload and key"
      );
    }
  } finally {
    await fixture.unmount();
  }
});

test("restarting is a preview and cannot create another review before due", async () => {
  const requests = [];
  const fixture = await mount([card], async (body) => {
    requests.push(body);
    return success;
  });
  try {
    await act(async () => fixture.result.current.flip());
    await act(async () => fixture.result.current.rate("GOOD"));
    await act(async () => fixture.result.current.restart());
    assert.equal(fixture.result.current.previewOnly, true);
    assert.equal(fixture.result.current.currentCard.progress.version, 0);
    await act(async () => fixture.result.current.flip());
    await act(async () => fixture.result.current.rate("HARD"));
    assert.equal(requests.length, 1);
    assert.equal(fixture.result.current.summary.totalReviewed, 0);
    await act(async () => fixture.result.current.nextPreview());
    assert.equal(fixture.result.current.isFinished, true);
  } finally {
    await fixture.unmount();
  }
});
test("definitive conflict requires reloading rather than retrying a stale card", async () => {
  let count = 0;
  const fixture = await mount([card], async () => {
    count++;
    return {
      ok: false,
      error: { status: 409, message: "stale", code: "CONFLICT" },
    };
  });
  try {
    await act(async () => fixture.result.current.flip());
    await act(async () => fixture.result.current.rate("GOOD"));
    await act(async () => fixture.result.current.retry());
    await act(async () => fixture.result.current.rate("HARD"));
    assert.equal(count, 1);
    assert.equal(fixture.result.current.requiresReload, true);
    assert.equal(fixture.result.current.summary.totalReviewed, 0);
  } finally {
    await fixture.unmount();
  }
});
test("two rapid submissions are serialized and count one confirmed result", async () => {
  let resolve;
  let count = 0;
  const fixture = await mount([card], () => {
    count++;
    return new Promise((done) => {
      resolve = done;
    });
  });
  try {
    await act(async () => fixture.result.current.flip());
    await act(async () => {
      const one = fixture.result.current.rate("GOOD");
      const two = fixture.result.current.rate("HARD");
      resolve(success);
      await Promise.all([one, two]);
    });
    assert.equal(count, 1);
    assert.equal(fixture.result.current.summary.totalReviewed, 1);
  } finally {
    await fixture.unmount();
  }
});

test("retry preserves the confirmed rating even after the user flips back to the front", async () => {
  const requests = [];
  const fixture = await mount([card], async (body) => {
    requests.push(body);
    return requests.length === 1
      ? {
          ok: false,
          error: { status: 0, code: "NETWORK_ERROR", message: "lost" },
        }
      : success;
  });
  try {
    await act(async () => fixture.result.current.flip());
    await act(async () => fixture.result.current.rate("GOOD"));
    await act(async () => fixture.result.current.flip());
    await act(async () => fixture.result.current.retry());
    assert.deepEqual(requests[1], requests[0]);
    assert.equal(fixture.result.current.summary.totalReviewed, 1);
  } finally {
    await fixture.unmount();
  }
});

test("a rate-limited review can be rated again without reloading the queue", async () => {
  const requests = [];
  let calls = 0;
  const fixture = await mount([card], async (body) => {
    requests.push(body);
    return ++calls === 1
      ? {
          ok: false,
          error: {
            status: 429,
            code: "RATE_LIMITED",
            message: "Bạn thao tác quá nhanh.",
          },
        }
      : success;
  });
  try {
    await act(async () => fixture.result.current.flip());
    await act(async () => fixture.result.current.rate("GOOD"));
    assert.equal(fixture.result.current.error, "Bạn thao tác quá nhanh.");
    assert.equal(
      fixture.result.current.requiresReload,
      false,
      "429 is not a stale-data conflict"
    );
    assert.equal(
      fixture.result.current.uncertain,
      false,
      "the server did not process it"
    );
    assert.equal(fixture.result.current.canRate, true);

    await act(async () => fixture.result.current.rate("GOOD"));
    assert.equal(requests.length, 2);
    assert.equal(fixture.result.current.summary.totalReviewed, 1);
    assert.equal(
      requests[1].expectedProgressVersion,
      null,
      "nothing was committed, so the original progress version still applies"
    );
  } finally {
    await fixture.unmount();
  }
});
