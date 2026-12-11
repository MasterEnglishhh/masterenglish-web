import { test } from "node:test";
import assert from "node:assert/strict";
import { act, loadHook, mountHook } from "./helpers/load-hook.mjs";
import * as draftForms from "../src/features/admin/content/model/draft-forms.model.ts";

// Hàm dựng payload là logic thật cần kiểm, chỉ client API là giả.
const loadCreateContent = (mocks) =>
  loadHook("src/features/admin/content/hooks/use-create-content.ts", "useCreateContent", { ...draftForms, ...mocks });
const event = { preventDefault() {} };
const sense = (patch = {}) => ({
  partOfSpeech: "NOUN", cefrLevel: "B1", meaningVi: "", definitionEn: "", examples: [{ en: "", vi: "" }], ...patch,
});

function setup(mocks) {
  const calls = { created: 0, closed: 0 };
  return mountHook(loadCreateContent(mocks), {
    onCreated: () => calls.created++,
    onClose: () => calls.closed++,
  }).then((fixture) => ({ fixture, calls }));
}

test("a word needs a Vietnamese meaning for every sense before anything is sent", async () => {
  let sent = 0;
  const { fixture, calls } = await setup({ createWordDraft: async () => (sent++, { success: true }) });
  try {
    await act(async () => fixture.current().patchWord({ lemma: "keep" }));
    await act(async () => fixture.current().submit(event));
    assert.match(fixture.current().error, /Nghĩa 1 chưa có nghĩa tiếng Việt/);
    assert.equal(sent, 0);
    assert.equal(calls.closed, 0);
  } finally {
    await fixture.close();
  }
});

test("saving a word sends trimmed values, drops empty optionals, then closes", async () => {
  let payload;
  const { fixture, calls } = await setup({
    createWordDraft: async (p) => ((payload = p), { success: true }),
  });
  try {
    await act(async () =>
      fixture.current().patchWord({
        lemma: " keep ",
        senses: [
          sense({ meaningVi: " giữ ", examples: [{ en: " Keep it. ", vi: "" }] }),
          sense({ partOfSpeech: "VERB", meaningVi: " giữ lại " }),
        ],
      })
    );
    await act(async () => fixture.current().setSourceId("src-1"));
    await act(async () => fixture.current().submit(event));
    assert.deepEqual(payload, {
      lemma: "keep", partOfSpeech: "NOUN", cefrLevel: "B1", meaningVi: "giữ",
      definitionEn: undefined, ipa: undefined, examplesEn: ["Keep it."], examplesVi: [null], sourceId: "src-1",
      extraSenses: [
        { partOfSpeech: "VERB", cefrLevel: "B1", meaningVi: "giữ lại", definitionEn: undefined, examplesEn: [], examplesVi: [] },
      ],
    });
    assert.deepEqual(calls, { created: 1, closed: 1 });
  } finally {
    await fixture.close();
  }
});

test("a deck needs a title, and is created through the deck endpoint", async () => {
  let deck;
  const { fixture, calls } = await setup({
    createDeckDraft: async (p) => ((deck = p), { success: true }),
    createWordDraft: async () => assert.fail("must not create a word"),
  });
  try {
    await act(async () => fixture.current().setContentType("DECK"));
    await act(async () => fixture.current().submit(event));
    assert.match(fixture.current().error, /Tiêu đề bộ thẻ/);
    await act(async () => fixture.current().patchDeck({ title: " TOEIC 600 ", level: "B2" }));
    await act(async () => fixture.current().submit(event));
    assert.match(fixture.current().error, /nguồn trích dẫn/);
    await act(async () => fixture.current().setSourceId("src-1"));
    await act(async () => fixture.current().submit(event));
    assert.match(fixture.current().error, /ít nhất một thẻ/);
    const sense = (id) => ({ senseId: id, lemma: id, partOfSpeech: "NOUN", cefrLevel: "B1", meaningVi: "x" });
    await act(async () => { fixture.current().addSense(sense("s1")); fixture.current().addSense(sense("s2")); });
    await act(async () => fixture.current().addSense(sense("s1"))); // chọn trùng bị bỏ qua
    await act(async () => fixture.current().removeSense("s2"));
    await act(async () => fixture.current().submit(event));
    assert.deepEqual(deck, { title: "TOEIC 600", description: undefined, level: "B2", wordSenseIds: ["s1"], sourceId: "src-1" });
    assert.deepEqual(calls, { created: 1, closed: 1 });
  } finally {
    await fixture.close();
  }
});

test("a server rejection keeps the dialog open and shows the reason", async () => {
  const { fixture, calls } = await setup({
    createWordDraft: async () => ({ success: false, error: { message: "Trùng từ vựng" } }),
  });
  try {
    await act(async () => fixture.current().patchWord({ lemma: "keep", senses: [sense({ meaningVi: "giữ" })] }));
    await act(async () => fixture.current().setSourceId("src-1"));
    await act(async () => fixture.current().submit(event));
    assert.equal(fixture.current().error, "Trùng từ vựng");
    assert.equal(fixture.current().isSubmitting, false);
    assert.deepEqual(calls, { created: 0, closed: 0 });
  } finally {
    await fixture.close();
  }
});

test("a word without a citation source is not sent: it could never be published", async () => {
  let sent = 0;
  const { fixture } = await setup({ createWordDraft: async () => (sent++, { success: true }) });
  try {
    await act(async () => fixture.current().patchWord({ lemma: "keep", senses: [sense({ meaningVi: "giữ" })] }));
    await act(async () => fixture.current().submit(event));
    assert.match(fixture.current().error, /nguồn trích dẫn/);
    assert.equal(sent, 0);
  } finally {
    await fixture.close();
  }
});
