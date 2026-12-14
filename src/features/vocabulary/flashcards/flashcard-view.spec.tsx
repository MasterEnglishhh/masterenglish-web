import assert from "node:assert/strict";
import { render } from "@testing-library/react";
import { beforeEach, describe, it, vi } from "vitest";
import type { WordSenseCardDto } from "../shared/vocabulary.model";
import { FlashcardView } from "./flashcard-view";

const studySessionCalls: Array<[string, string, boolean]> = [];
let mockPracticeState: {
  currentIndex: number;
  totalCards: number;
  currentCard: WordSenseCardDto | null;
  flipped: boolean;
  isPending: boolean;
  error: string | null;
  isFinished: boolean;
  summary: {
    totalReviewed: number;
    againCount: number;
    hardCount: number;
    goodCount: number;
  };
  flip: () => void;
  toggleSave: () => Promise<void>;
  rate: () => Promise<void>;
  retry: () => Promise<void>;
  restart: () => void;
  canRate: boolean;
  uncertain: boolean;
  requiresReload: boolean;
  previewOnly: boolean;
  nextPreview: () => void;
  isSaving: boolean;
};

vi.mock("@/features/learning", () => ({
  useStudySession: (sourceType: string, sourceId: string, enabled: boolean) => {
    studySessionCalls.push([sourceType, sourceId, enabled]);
    return { warning: null };
  },
}));

vi.mock("./use-vocabulary-practice", () => ({
  useVocabularyPractice: () => mockPracticeState,
}));

vi.mock("./use-flashcard-hotkeys", () => ({
  useFlashcardHotkeys: () => {},
}));

vi.mock("./flashcard-finished", () => ({
  FlashcardFinished: () => null,
}));

vi.mock("../shared/pronunciation-player", () => ({
  PronunciationPlayer: () => null,
}));

vi.mock("@/components/shared/feedback/empty-state", () => ({
  EmptyState: () => null,
}));

function makeCard(wordSenseId: string, position: number): WordSenseCardDto {
  return {
    deckId: "deck-1",
    deckRevisionId: "rev-1",
    position,
    wordSenseId,
    wordId: `word-${position}`,
    wordRevisionId: `word-rev-${position}`,
    lemma: `word-${position}`,
    ipa: null,
    partOfSpeech: "noun",
    cefrLevel: "A1",
    meaningVi: `nghĩa ${position}`,
    definitionEn: null,
    examples: [],
    audioUrl: null,
  };
}

describe("FlashcardView study session anchoring", () => {
  const cards = [makeCard("sense-1", 0), makeCard("sense-2", 1)];

  beforeEach(() => {
    studySessionCalls.length = 0;
    mockPracticeState = {
      currentIndex: 0,
      totalCards: 2,
      currentCard: cards[0],
      flipped: false,
      isPending: false,
      error: null,
      isFinished: false,
      summary: { totalReviewed: 0, againCount: 0, hardCount: 0, goodCount: 0 },
      flip: () => {},
      toggleSave: async () => {},
      rate: async () => {},
      retry: async () => {},
      restart: () => {},
      canRate: true,
      uncertain: false,
      requiresReload: false,
      previewOnly: false,
      nextPreview: () => {},
      isSaving: false,
    };
  });

  it("mặt sau thẻ chỉ có nền chàm để chữ trắng luôn đọc được", () => {
    mockPracticeState.flipped = true;
    const view = render(<FlashcardView cards={cards} />);
    const back = view.getByText("NGHĨA & VÍ DỤ").parentElement!;
    assert.match(back.className, /#5a54e8/);
    assert.doesNotMatch(back.className, /#fff/);
  });

  it("neo phiên học vào thẻ đầu tiên và tắt enabled khi hoàn thành lượt", () => {
    const view = render(<FlashcardView cards={cards} />);
    assert.deepEqual(studySessionCalls.at(-1), ["FLASHCARD", "sense-1", true]);

    mockPracticeState = {
      ...mockPracticeState,
      currentIndex: 1,
      currentCard: cards[1],
    };
    view.rerender(<FlashcardView cards={cards} />);
    assert.deepEqual(studySessionCalls.at(-1), ["FLASHCARD", "sense-1", true]);

    mockPracticeState = {
      ...mockPracticeState,
      currentIndex: 2,
      currentCard: null,
      isFinished: true,
    };
    view.rerender(<FlashcardView cards={cards} />);
    assert.deepEqual(studySessionCalls.at(-1), ["FLASHCARD", "sense-1", false]);
  });
});
