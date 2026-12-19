import { test, vi } from "vitest";
import assert from "node:assert/strict";
import { act, renderHook } from "@testing-library/react";
import * as api from "@/features/vocabulary/shared/vocabulary.api";
import { useWordList } from "@/features/vocabulary/catalog/use-word-list";
const filter = { q: "", cefrLevel: "", partOfSpeech: "" };
const word = (id) => ({ id, lemma: id, senses: [] });
const pageOf = (items, extra = {}) => ({
  ok: true,
  data: {
    items,
    page: 0,
    size: 12,
    totalItems: items.length,
    totalPages: 1,
    hasNext: false,
    ...extra,
  },
});

function deferred() {
  let resolve;
  const promise = new Promise((r) => (resolve = r));
  return { promise, resolve };
}

test("a slow response for an old filter never overwrites the newer one", async () => {
  const slow = deferred();
  const fetchWords = async ({ q }) =>
    q === "old" ? slow.promise : pageOf([word("new")]);
  vi.spyOn(api, "fetchWords").mockImplementation(fetchWords);
  const fixture = renderHook(useWordList, {
    initialProps: {
      mode: "words",
      page: 0,
      filter: { ...filter, q: "old" },
      changePage: () => {},
    },
  });
  await act(async () => {});
  try {
    await act(async () =>
      fixture.rerender({
        mode: "words",
        page: 0,
        filter: { ...filter, q: "new" },
        changePage: () => {},
      })
    );
    assert.equal(fixture.result.current.data.words[0].id, "new");
    await act(async () => slow.resolve(pageOf([word("old")])));
    assert.equal(
      fixture.result.current.data.words[0].id,
      "new",
      "the old response must be dropped"
    );
  } finally {
    await fixture.unmount();
  }
});

test("a page past the end steps back to the last page instead of showing an empty list", async () => {
  const requested = [];
  const fetchWords = async () =>
    pageOf([], { page: 4, totalItems: 30, totalPages: 3 });
  vi.spyOn(api, "fetchWords").mockImplementation(fetchWords);
  const fixture = renderHook(useWordList, {
    initialProps: {
      mode: "words",
      page: 4,
      filter,
      changePage: (p) => requested.push(p),
    },
  });
  await act(async () => {});
  try {
    assert.deepEqual(requested, [2]);
    assert.equal(
      fixture.result.current.data,
      null,
      "no data is shown for the invalid page"
    );
  } finally {
    await fixture.unmount();
  }
});

test("saved mode reads the notebook and maps items to `saved`", async () => {
  const fetchSavedWords = async () =>
    pageOf([{ wordSenseId: "s1", lemma: "keep" }]);
  vi.spyOn(api, "fetchSavedWords").mockImplementation(fetchSavedWords);
  const fixture = renderHook(useWordList, {
    initialProps: {
      mode: "saved",
      page: 0,
      filter,
      changePage: () => {},
    },
  });
  await act(async () => {});
  try {
    assert.equal(fixture.result.current.data.saved[0].wordSenseId, "s1");
    assert.deepEqual(fixture.result.current.data.words, []);
  } finally {
    await fixture.unmount();
  }
});

test("a failed request exposes the message and no data", async () => {
  const fetchWords = async () => ({
    ok: false,
    error: { message: "Dịch vụ gián đoạn" },
  });
  vi.spyOn(api, "fetchWords").mockImplementation(fetchWords);
  const fixture = renderHook(useWordList, {
    initialProps: {
      mode: "words",
      page: 0,
      filter,
      changePage: () => {},
    },
  });
  await act(async () => {});
  try {
    assert.equal(fixture.result.current.error, "Dịch vụ gián đoạn");
    assert.equal(fixture.result.current.data, null);
  } finally {
    await fixture.unmount();
  }
});
