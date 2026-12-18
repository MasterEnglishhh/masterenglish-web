import assert from "node:assert/strict";
import { act, renderHook } from "@testing-library/react";
import type { FormEvent } from "react";
import { beforeEach, describe, it, vi } from "vitest";
import type {
  CreateDeckDraftPayload,
  CreateWordDraftPayload,
} from "../model/content.model";
import { useCreateContent } from "./use-create-content";

type ApiMockResult = {
  ok: boolean;
  data?: unknown;
  error?: { message: string };
};

let wordHandler: (payload: CreateWordDraftPayload) => Promise<ApiMockResult>;
let deckHandler: (payload: CreateDeckDraftPayload) => Promise<ApiMockResult>;

vi.mock("../api/content.api", () => ({
  createWordDraft: (payload: CreateWordDraftPayload) => wordHandler(payload),
  createDeckDraft: (payload: CreateDeckDraftPayload) => deckHandler(payload),
  createGrammarTopicDraft: async () => ({ ok: true, data: {} }),
  createGrammarLessonDraft: async () => ({ ok: true, data: {} }),
  createQuestionDraft: async () => ({ ok: true, data: {} }),
  createQuestionGroupDraft: async () => ({ ok: true, data: {} }),
  createPracticeSetDraft: async () => ({ ok: true, data: {} }),
}));

const submitEvent = { preventDefault() {} } as unknown as FormEvent;
const makeSense = (patch = {}) => ({
  partOfSpeech: "NOUN",
  cefrLevel: "B1",
  meaningVi: "",
  definitionEn: "",
  examples: [{ en: "", vi: "" }],
  ...patch,
});

describe("useCreateContent", () => {
  beforeEach(() => {
    wordHandler = async () => ({ ok: true, data: {} });
    deckHandler = async () => ({ ok: true, data: {} });
  });

  function setup() {
    const calls = { created: 0, closed: 0 };
    const hook = renderHook(() =>
      useCreateContent({
        onCreated: () => {
          calls.created += 1;
        },
        onClose: () => {
          calls.closed += 1;
        },
      })
    );
    return { ...hook, calls };
  }

  it("a word needs a Vietnamese meaning for every sense before anything is sent", async () => {
    let sent = 0;
    wordHandler = async () => {
      sent += 1;
      return { ok: true, data: {} };
    };
    const { result, calls } = setup();
    await act(async () => result.current.patchWord({ lemma: "keep" }));
    await act(async () => result.current.submit(submitEvent));
    assert.match(
      result.current.error ?? "",
      /Nghĩa 1 chưa có nghĩa tiếng Việt/
    );
    assert.equal(sent, 0);
    assert.equal(calls.closed, 0);
  });

  it("saving a word sends trimmed values, drops empty optionals, then closes", async () => {
    let payload: CreateWordDraftPayload | undefined;
    wordHandler = async (p) => {
      payload = p;
      return { ok: true, data: {} };
    };
    const { result, calls } = setup();
    await act(async () =>
      result.current.patchWord({
        lemma: " keep ",
        senses: [
          makeSense({
            meaningVi: " giữ ",
            examples: [{ en: " Keep it. ", vi: "" }],
          }),
          makeSense({ partOfSpeech: "VERB", meaningVi: " giữ lại " }),
        ],
      })
    );
    await act(async () => result.current.setSourceId("src-1"));
    await act(async () => result.current.submit(submitEvent));
    assert.deepEqual(payload, {
      lemma: "keep",
      partOfSpeech: "NOUN",
      cefrLevel: "B1",
      meaningVi: "giữ",
      definitionEn: undefined,
      ipa: undefined,
      examplesEn: ["Keep it."],
      examplesVi: [null],
      sourceId: "src-1",
      extraSenses: [
        {
          partOfSpeech: "VERB",
          cefrLevel: "B1",
          meaningVi: "giữ lại",
          definitionEn: undefined,
          examplesEn: [],
          examplesVi: [],
        },
      ],
    });
    assert.deepEqual(calls, { created: 1, closed: 1 });
  });

  it("a deck needs a title, and is created through the deck endpoint", async () => {
    let deck: CreateDeckDraftPayload | undefined;
    deckHandler = async (p) => {
      deck = p;
      return { ok: true, data: {} };
    };
    wordHandler = async () => assert.fail("must not create a word");

    const { result, calls } = setup();
    await act(async () => result.current.setContentType("DECK"));
    await act(async () => result.current.submit(submitEvent));
    assert.match(result.current.error ?? "", /Tiêu đề bộ thẻ/);

    await act(async () =>
      result.current.patchDeck({ title: " TOEIC 600 ", level: "B2" })
    );
    await act(async () => result.current.submit(submitEvent));
    assert.match(result.current.error ?? "", /nguồn trích dẫn/);

    await act(async () => result.current.setSourceId("src-1"));
    await act(async () => result.current.submit(submitEvent));
    assert.match(result.current.error ?? "", /ít nhất một thẻ/);

    const makeSenseRef = (id: string) => ({
      senseId: id,
      wordId: `w-${id}`,
      lemma: id,
      partOfSpeech: "NOUN",
      cefrLevel: "B1",
      meaningVi: "x",
    });
    await act(async () => {
      result.current.addSense(makeSenseRef("s1"));
      result.current.addSense(makeSenseRef("s2"));
    });
    await act(async () => result.current.addSense(makeSenseRef("s1")));
    await act(async () => result.current.removeSense("s2"));
    await act(async () => result.current.submit(submitEvent));

    assert.deepEqual(deck, {
      title: "TOEIC 600",
      description: undefined,
      level: "B2",
      wordSenseIds: ["s1"],
      sourceId: "src-1",
    });
    assert.deepEqual(calls, { created: 1, closed: 1 });
  });

  it("a server rejection keeps the dialog open and shows the reason", async () => {
    wordHandler = async () => ({
      ok: false,
      error: { message: "Trùng từ vựng" },
    });
    const { result, calls } = setup();
    await act(async () =>
      result.current.patchWord({
        lemma: "keep",
        senses: [makeSense({ meaningVi: "giữ" })],
      })
    );
    await act(async () => result.current.setSourceId("src-1"));
    await act(async () => result.current.submit(submitEvent));
    assert.equal(result.current.error, "Trùng từ vựng");
    assert.equal(result.current.isSubmitting, false);
    assert.deepEqual(calls, { created: 0, closed: 0 });
  });

  it("a word without a citation source is not sent: it could never be published", async () => {
    let sent = 0;
    wordHandler = async () => {
      sent += 1;
      return { ok: true, data: {} };
    };
    const { result } = setup();
    await act(async () =>
      result.current.patchWord({
        lemma: "keep",
        senses: [makeSense({ meaningVi: "giữ" })],
      })
    );
    await act(async () => result.current.submit(submitEvent));
    assert.match(result.current.error ?? "", /nguồn trích dẫn/);
    assert.equal(sent, 0);
  });
});
