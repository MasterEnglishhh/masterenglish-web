"use client";

import { useForm, useWatch } from "react-hook-form";
import { useRef, useState, type FormEvent } from "react";
import type { ApiResult } from "@/lib/http/result";
import {
  createDeckDraft,
  createGrammarLessonDraft,
  createGrammarTopicDraft,
  createPracticeSetDraft,
  createQuestionDraft,
  createQuestionGroupDraft,
  createWordDraft,
} from "../api/content.api";
import type { PublishedSense } from "../api/content-lookup.api";
import type { ContentType } from "../model/content.model";
import {
  buildCreatePayload,
  createInitialDrafts,
  validateCreateDraft,
  type CreateDraftMap,
  type CreatePayloadMap,
} from "../model/content-type-registry";
import type { DeckDraft, WordDraft } from "../model/drafts/draft-forms.model";

export type { DeckDraft, WordDraft };

const CREATE_SUBMITTERS: {
  [K in ContentType]: (
    payload: CreatePayloadMap[K]
  ) => Promise<ApiResult<unknown>>;
} = {
  WORD: (p) => createWordDraft(p),
  DECK: (p) => createDeckDraft(p),
  GRAMMAR_TOPIC: (p) => createGrammarTopicDraft(p),
  GRAMMAR_LESSON: (p) => createGrammarLessonDraft(p),
  QUESTION: (p) => createQuestionDraft(p),
  QUESTION_GROUP: (p) => createQuestionGroupDraft(p),
  PRACTICE_SET: (p) => createPracticeSetDraft(p),
};

function submitViaRegistry<K extends ContentType>(
  type: K,
  drafts: CreateDraftMap,
  sourceId: string,
  deckSenseIds: string[]
): Promise<ApiResult<unknown>> {
  const payload = buildCreatePayload(type, drafts[type], {
    sourceId,
    deckSenseIds,
  });
  return CREATE_SUBMITTERS[type](payload);
}

export function useCreateContent({
  onCreated,
  onClose,
}: {
  onCreated: () => void;
  onClose: () => void;
}) {
  const [contentType, setContentType] = useState<ContentType>("WORD");
  const { control, getValues, setValue } = useForm<{ drafts: CreateDraftMap }>({
    defaultValues: { drafts: createInitialDrafts() },
  });
  const drafts = useWatch({ control, name: "drafts" });
  const [sourceId, setSourceId] = useState("");
  const [deckSenses, setDeckSenses] = useState<PublishedSense[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submittingRef = useRef(false);

  const patchDraft =
    <K extends ContentType>(type: K) =>
    (patch: Partial<CreateDraftMap[K]>) => {
      const prev = getValues("drafts");
      setValue(
        "drafts",
        { ...prev, [type]: { ...prev[type], ...patch } },
        { shouldDirty: true }
      );
    };

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submittingRef.current) return;
    setError(null);
    const problem = validateCreateDraft(contentType, drafts[contentType], {
      sourceId,
      deckSenseIds: deckSenses.map((s) => s.senseId),
    });
    if (problem) return setError(problem);

    submittingRef.current = true;
    setIsSubmitting(true);
    try {
      const res = await submitViaRegistry(
        contentType,
        drafts,
        sourceId,
        deckSenses.map((s) => s.senseId)
      );
      if (res.ok) {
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

  return {
    contentType,
    setContentType,
    word: drafts.WORD,
    patchWord: patchDraft("WORD"),
    deck: drafts.DECK,
    patchDeck: patchDraft("DECK"),
    grammarTopic: drafts.GRAMMAR_TOPIC,
    patchGrammarTopic: patchDraft("GRAMMAR_TOPIC"),
    grammarLesson: drafts.GRAMMAR_LESSON,
    patchGrammarLesson: patchDraft("GRAMMAR_LESSON"),
    question: drafts.QUESTION,
    patchQuestion: patchDraft("QUESTION"),
    questionGroup: drafts.QUESTION_GROUP,
    patchQuestionGroup: patchDraft("QUESTION_GROUP"),
    practiceSet: drafts.PRACTICE_SET,
    patchPracticeSet: patchDraft("PRACTICE_SET"),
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
