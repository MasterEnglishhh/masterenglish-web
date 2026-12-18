import assert from "node:assert/strict";
import { render, screen } from "@testing-library/react";
import { describe, it, vi } from "vitest";
import {
  emptyQuestion,
  emptyQuestionGroup,
} from "../../model/content-payloads.model";
import {
  emptyDeck,
  emptyGrammarLesson,
  emptyGrammarTopic,
  emptyPracticeSet,
  emptyWord,
} from "../../model/drafts/draft-forms.model";
import { CreateContentModal } from "./create-content-modal";

vi.mock("../../hooks/use-create-content", () => ({
  useCreateContent: () => ({
    contentType: "WORD",
    setContentType: vi.fn(),
    word: emptyWord(),
    patchWord: vi.fn(),
    deck: emptyDeck,
    patchDeck: vi.fn(),
    grammarTopic: emptyGrammarTopic,
    patchGrammarTopic: vi.fn(),
    grammarLesson: emptyGrammarLesson,
    patchGrammarLesson: vi.fn(),
    question: emptyQuestion(),
    patchQuestion: vi.fn(),
    questionGroup: emptyQuestionGroup(),
    patchQuestionGroup: vi.fn(),
    practiceSet: emptyPracticeSet(),
    patchPracticeSet: vi.fn(),
    sourceId: "",
    setSourceId: vi.fn(),
    deckSenses: [],
    addSense: vi.fn(),
    removeSense: vi.fn(),
    isSubmitting: false,
    error: null,
    submit: vi.fn(),
  }),
}));

vi.mock("../vocabulary/word-draft-fields", () => ({
  WordDraftFields: () => null,
}));

vi.mock("../../pickers/source-select", () => ({
  SourceSelect: () => null,
}));

describe("CreateContentModal", () => {
  it("quản trị nội dung tạo được bộ thẻ mà không cần vai trò LEARNER", () => {
    render(<CreateContentModal onClose={() => {}} onCreated={() => {}} />);
    assert.equal(
      screen.getByRole("button", { name: "Bộ thẻ" }).hasAttribute("disabled"),
      false
    );
    assert.equal(
      screen.getByRole("button", { name: "Từ vựng" }).hasAttribute("disabled"),
      false
    );
  });
});
