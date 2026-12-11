"use client";

import { useRef, useState, type FormEvent } from "react";
import { createDeckDraft, createWordDraft } from "../lib/admin-client";
import {
  createGrammarLessonDraft,
  createGrammarTopicDraft,
  createPracticeSetDraft,
  createQuestionDraft,
  createQuestionGroupDraft,
} from "../lib/admin-content-client";
import {
  buildGroupData,
  buildQuestionData,
  buildSetItems,
  groupError,
  questionError,
} from "../lib/content-payloads";
import type { PublishedSense } from "../lib/content-lookup-client";
import {
  emptyDeck,
  emptyGrammarLesson,
  emptyGrammarTopic,
  emptyWord,
  lessonData,
  lessonError,
  topicData,
  wordCreatePayload,
  wordError,
  type DeckDraft,
  type GrammarLessonDraft,
  type GrammarTopicDraft,
  type WordDraft,
} from "../lib/draft-forms";
import type { ContentType } from "../types/content-ops";
import {
  emptyPracticeSet,
  emptyQuestion,
  emptyQuestionGroup,
  type PracticeSetDraft,
  type QuestionDraft,
  type QuestionGroupDraft,
} from "../components/content/practice-draft-fields";

export type { DeckDraft, WordDraft };

export function useCreateContent({
  onCreated,
  onClose,
}: {
  onCreated: () => void;
  onClose: () => void;
}) {
  const [contentType, setContentType] = useState<ContentType>("WORD");
  const [word, setWord] = useState(emptyWord);
  const [deck, setDeck] = useState(emptyDeck);
  const [grammarTopic, setGrammarTopic] = useState(emptyGrammarTopic);
  const [grammarLesson, setGrammarLesson] = useState(emptyGrammarLesson);
  const [question, setQuestion] = useState(emptyQuestion);
  const [questionGroup, setQuestionGroup] = useState(emptyQuestionGroup);
  const [practiceSet, setPracticeSet] = useState(emptyPracticeSet);
  const [sourceId, setSourceId] = useState("");
  const [deckSenses, setDeckSenses] = useState<PublishedSense[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submittingRef = useRef(false);

  const patchWord = (patch: Partial<WordDraft>) =>
    setWord((p) => ({ ...p, ...patch }));
  const patchDeck = (patch: Partial<DeckDraft>) =>
    setDeck((p) => ({ ...p, ...patch }));
  const patchGrammarTopic = (patch: Partial<GrammarTopicDraft>) =>
    setGrammarTopic((p) => ({ ...p, ...patch }));
  const patchGrammarLesson = (patch: Partial<GrammarLessonDraft>) =>
    setGrammarLesson((p) => ({ ...p, ...patch }));
  const patchQuestion = (patch: Partial<QuestionDraft>) =>
    setQuestion((p) => ({ ...p, ...patch }));
  const patchQuestionGroup = (patch: Partial<QuestionGroupDraft>) =>
    setQuestionGroup((p) => ({ ...p, ...patch }));
  const patchPracticeSet = (patch: Partial<PracticeSetDraft>) =>
    setPracticeSet((p) => ({ ...p, ...patch }));

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submittingRef.current) return;
    setError(null);
    if (contentType === "DECK" && !deck.title.trim())
      return setError("Vui lòng nhập Tiêu đề bộ thẻ Flashcard.");
    if (
      contentType === "GRAMMAR_TOPIC" &&
      (!grammarTopic.name.trim() || !grammarTopic.slug.trim())
    )
      return setError("Vui lòng nhập Tên và Slug cho chủ điểm ngữ pháp.");
    if (contentType === "PRACTICE_SET" && !practiceSet.title.trim())
      return setError("Vui lòng nhập Tiêu đề bộ đề.");
    const draftError =
      contentType === "WORD"
        ? wordError(word)
        : contentType === "GRAMMAR_LESSON"
          ? lessonError(grammarLesson)
          : contentType === "QUESTION"
        ? questionError(question)
        : contentType === "QUESTION_GROUP"
          ? groupError(questionGroup)
          : contentType === "PRACTICE_SET" &&
              practiceSet.selectionMode === "FIXED" &&
              practiceSet.items.length === 0
            ? "Vui lòng chọn ít nhất một câu hoặc nhóm cho bộ đề."
            : null;
    if (draftError) return setError(draftError);
    if (!sourceId) return setError("Vui lòng chọn hoặc thêm nguồn trích dẫn.");
    if (contentType === "DECK" && deckSenses.length === 0)
      return setError("Vui lòng chọn ít nhất một thẻ (nghĩa từ đã xuất bản) cho bộ.");

    submittingRef.current = true;
    setIsSubmitting(true);
    try {
      const res = await dispatchCreate();
      if (res.success) {
        onCreated();
        onClose();
      } else {
        setError(res.error.message);
      }
    } catch {
      setError("Không thể gửi bản thảo. Vui lòng thử lại.");
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  function dispatchCreate() {
    if (contentType === "WORD") {
      return createWordDraft(wordCreatePayload(word, sourceId));
    }
    if (contentType === "DECK") {
      return createDeckDraft({
        title: deck.title.trim(),
        description: deck.description.trim() || undefined,
        level: deck.level,
        wordSenseIds: deckSenses.map((s) => s.senseId),
        sourceId,
      });
    }
    if (contentType === "GRAMMAR_TOPIC") {
      return createGrammarTopicDraft({
        sourceIds: [sourceId],
        data: topicData(grammarTopic),
      });
    }
    if (contentType === "GRAMMAR_LESSON") {
      return createGrammarLessonDraft({ sourceIds: [sourceId], data: lessonData(grammarLesson) });
    }
    if (contentType === "QUESTION") {
      return createQuestionDraft({
        sourceIds: [sourceId],
        data: buildQuestionData(question),
      });
    }
    if (contentType === "QUESTION_GROUP") {
      return createQuestionGroupDraft({
        sourceIds: [sourceId],
        data: buildGroupData(questionGroup),
      });
    }
    return createPracticeSetDraft({
      sourceIds: [sourceId],
      data: {
        category: practiceSet.category,
        title: practiceSet.title.trim(),
        description: practiceSet.description.trim() || null,
        part_number: practiceSet.partNumber ? Number(practiceSet.partNumber) : null,
        difficulty: practiceSet.difficulty,
        selection_mode: practiceSet.selectionMode,
        selection_config:
          practiceSet.selectionMode === "DYNAMIC"
            ? { questionCount: practiceSet.questionCount }
            : {},
        time_limit_seconds: practiceSet.timeLimitMinutes
          ? Number(practiceSet.timeLimitMinutes) * 60
          : null,
        items: practiceSet.selectionMode === "FIXED" ? buildSetItems(practiceSet.items) : [],
      },
    });
  }

  return {
    contentType,
    setContentType,
    word,
    patchWord,
    deck,
    patchDeck,
    grammarTopic,
    patchGrammarTopic,
    grammarLesson,
    patchGrammarLesson,
    question,
    patchQuestion,
    questionGroup,
    patchQuestionGroup,
    practiceSet,
    patchPracticeSet,
    sourceId,
    setSourceId,
    deckSenses,
    addSense: (sense: PublishedSense) =>
      setDeckSenses((p) =>
        p.some((i) => i.senseId === sense.senseId) ? p : [...p, sense]
      ),
    removeSense: (senseId: string) =>
      setDeckSenses((p) => p.filter((i) => i.senseId !== senseId)),
    isSubmitting,
    error,
    submit,
  };
}
