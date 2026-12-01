"use client";

import { useState, type FormEvent } from "react";
import { createDeckDraft, createWordDraft } from "../lib/admin-client";
import {
  createGrammarLessonDraft,
  createGrammarTopicDraft,
  createPracticeSetDraft,
  createQuestionDraft,
  createQuestionGroupDraft,
} from "../lib/admin-content-client";
import type { PublishedSense } from "../lib/content-lookup-client";
import type { ContentType } from "../types/content-ops";
import {
  emptyGrammarLesson,
  emptyGrammarTopic,
  type GrammarLessonDraft,
  type GrammarTopicDraft,
} from "../components/content/grammar-draft-fields";
import {
  emptyPracticeSet,
  emptyQuestion,
  emptyQuestionGroup,
  type PracticeSetDraft,
  type QuestionDraft,
  type QuestionGroupDraft,
} from "../components/content/practice-draft-fields";

export interface WordDraft {
  lemma: string;
  partOfSpeech: string;
  cefrLevel: string;
  meaningVi: string;
  definitionEn: string;
  ipa: string;
  exampleEn: string;
  exampleVi: string;
}

export interface DeckDraft {
  title: string;
  description: string;
  level: string;
}

const emptyWord: WordDraft = {
  lemma: "",
  partOfSpeech: "NOUN",
  cefrLevel: "B1",
  meaningVi: "",
  definitionEn: "",
  ipa: "",
  exampleEn: "",
  exampleVi: "",
};
const emptyDeck: DeckDraft = { title: "", description: "", level: "B1" };

export function useCreateContent({
  onCreated,
  onClose,
  canCreateDeck,
}: {
  onCreated: () => void;
  onClose: () => void;
  canCreateDeck: boolean;
}) {
  const [selectedType, setSelectedType] = useState<ContentType>("WORD");
  const contentType: ContentType =
    selectedType === "DECK" && !canCreateDeck ? "WORD" : selectedType;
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
    setError(null);
    if (contentType === "WORD" && (!word.lemma.trim() || !word.meaningVi.trim()))
      return setError("Vui lòng nhập đầy đủ Từ vựng và Nghĩa tiếng Việt.");
    if (contentType === "DECK" && !deck.title.trim())
      return setError("Vui lòng nhập Tiêu đề bộ thẻ Flashcard.");
    if (!sourceId) return setError("Vui lòng chọn hoặc thêm nguồn trích dẫn.");
    if (contentType === "DECK" && deckSenses.length === 0)
      return setError("Vui lòng chọn ít nhất một thẻ (nghĩa từ đã xuất bản) cho bộ.");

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
      setIsSubmitting(false);
    }
  }

  function dispatchCreate() {
    if (contentType === "WORD") {
      return createWordDraft({
        lemma: word.lemma.trim(),
        partOfSpeech: word.partOfSpeech,
        cefrLevel: word.cefrLevel,
        meaningVi: word.meaningVi.trim(),
        definitionEn: word.definitionEn.trim() || undefined,
        ipa: word.ipa.trim() || undefined,
        examplesEn: word.exampleEn.trim() ? [word.exampleEn.trim()] : undefined,
        examplesVi: word.exampleVi.trim() ? [word.exampleVi.trim()] : undefined,
        sourceId,
      });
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
        data: {
          slug: grammarTopic.slug.trim(),
          name: grammarTopic.name.trim(),
          description: grammarTopic.description.trim() || null,
          difficulty: grammarTopic.difficulty,
          sort_order: grammarTopic.sortOrder,
        },
      });
    }
    if (contentType === "GRAMMAR_LESSON") {
      const blocks: Record<string, unknown>[] = [];
      if (grammarLesson.heading.trim())
        blocks.push({ type: "heading", text: grammarLesson.heading.trim() });
      blocks.push({ type: "paragraph", text: grammarLesson.paragraph.trim() });
      if (grammarLesson.exampleEn.trim())
        blocks.push({
          type: "example",
          example_en: grammarLesson.exampleEn.trim(),
          example_vi: grammarLesson.exampleVi.trim() || null,
        });
      if (grammarLesson.note.trim())
        blocks.push({ type: "note", text: grammarLesson.note.trim() });
      return createGrammarLessonDraft({
        sourceIds: [sourceId],
        data: {
          topic_id: grammarLesson.topicId.trim(),
          slug: grammarLesson.slug.trim(),
          title: grammarLesson.title.trim(),
          estimated_minutes: grammarLesson.estimatedMinutes,
          sort_order: grammarLesson.sortOrder,
          body: { blocks },
        },
      });
    }
    if (contentType === "QUESTION") {
      const opts = [
        question.optionA,
        question.optionB,
        question.optionC,
        question.optionD,
      ].map((body, idx) => ({
        id: crypto.randomUUID(),
        position: idx + 1,
        body: body.trim(),
      }));
      return createQuestionDraft({
        sourceIds: [sourceId],
        data: {
          category: question.category,
          part_number: question.partNumber ? Number(question.partNumber) : null,
          question_type_code: "SINGLE_CHOICE",
          practice_mode: "STANDARD",
          difficulty: question.difficulty,
          prompt: question.prompt.trim(),
          options: opts,
          answer_key: { correctOptionId: opts[question.correctIndex].id },
          explanation: question.explanation.trim() || null,
          materials: [],
          topic_ids: question.topicId.trim() ? [question.topicId.trim()] : [],
          word_sense_ids: [],
        },
      });
    }
    if (contentType === "QUESTION_GROUP") {
      const materials: Record<string, unknown>[] = [];
      if (questionGroup.passageText.trim()) {
        materials.push({
          material_key: "passage",
          material_type: "RICH_TEXT",
          visibility: "BEFORE_SUBMIT",
          position: 1,
          body: {
            document_kind: "ARTICLE",
            blocks: [
              {
                type: "paragraph",
                inlines: [{ type: "text", text: questionGroup.passageText.trim() }],
              },
            ],
          },
        });
      }
      if (questionGroup.transcriptText.trim()) {
        materials.push({
          material_key: "transcript",
          material_type: "TRANSCRIPT",
          visibility: "AFTER_SUBMIT",
          position: materials.length + 1,
          body: {
            segments: [
              {
                type: "speech",
                speaker: "N",
                text: questionGroup.transcriptText.trim(),
              },
            ],
          },
        });
      }
      return createQuestionGroupDraft({
        sourceIds: [sourceId],
        data: {
          category: questionGroup.category,
          part_number: questionGroup.partNumber,
          group_type: questionGroup.groupType,
          title: questionGroup.title.trim(),
          materials,
        },
      });
    }
    const items = practiceSet.itemIdsText
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((qid, i) => ({ position: i + 1, question_id: qid }));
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
        items,
      },
    });
  }

  return {
    contentType,
    setContentType: (type: ContentType) => {
      if (type !== "DECK" || canCreateDeck) setSelectedType(type);
    },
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
