"use client";
import type { ReactNode, ComponentType } from "react";
import type { useCreateContent } from "../../hooks/use-create-content";
import type { DraftFormModel } from "../../model/content-type-registry";
import type { ContentType } from "../../model/content.model";
import { ContentDataPreview } from "../../components/preview/content-data-preview";
import { DeckSensePicker } from "../../pickers/deck-sense-picker";
import { DeckDraftFields } from "../vocabulary/deck-draft-fields";
import { Textarea } from "@/components/ui/forms/textarea";
import { ADMIN_NOTE_CLASS, DraftField } from "./draft-field";
import {
  GrammarLessonDraftFields,
  GrammarTopicDraftFields,
} from "../grammar-draft-fields";
import {
  ChoiceFields,
  PracticeSetDraftFields,
  QuestionDraftFields,
  QuestionGroupDraftFields,
} from "../practice/practice-draft-fields";
import { WordDraftFields } from "../vocabulary/word-draft-fields";
import { Input } from "@/components/ui/forms/input";
import { useContentRefs } from "../../hooks/use-content-refs";
import { SetItemPicker } from "../../pickers/set-item-picker";
import { GroupFields } from "../practice/group-edit-fields";
import type { SetEdit } from "../../model/drafts/draft-edits.model";
function SetFields({
  value,
  onChange,
}: {
  value: SetEdit;
  onChange: (patch: Partial<SetEdit>) => void;
}) {
  const refs = useContentRefs(value.items?.map((item) => item.id) ?? []);
  const items = value.items?.map((item) => ({
    ...item,
    title: item.title || refs.get(item.id)?.title || item.id,
  }));
  return (
    <div className="space-y-3.5">
      <DraftField label="Tiêu đề bộ đề *">
        <Input
          value={value.title}
          onChange={(e) => onChange({ title: e.target.value })}
        />
      </DraftField>
      <DraftField label="Giới hạn thời gian · phút, để trống = không giới hạn">
        <Input
          type="number"
          min={1}
          value={value.timeLimitMinutes}
          onChange={(e) => onChange({ timeLimitMinutes: e.target.value })}
        />
      </DraftField>
      <DraftField label="Mô tả">
        <Textarea
          value={value.description}
          onChange={(e) => onChange({ description: e.target.value })}
        />
      </DraftField>
      {items ? (
        <SetItemPicker
          items={items}
          onChange={(picked) => onChange({ items: picked })}
        />
      ) : (
        <p className={ADMIN_NOTE_CLASS}>
          Danh sách câu của bộ đề này chỉ sửa được ở phần JSON.
        </p>
      )}
    </div>
  );
}
type CreateState = ReturnType<typeof useCreateContent>;
export type EditDraftMap = { [F in DraftFormModel as F["type"]]: F["draft"] };
export type Patch<D> = Partial<D> | ((prev: D) => Partial<D>);
export const contentViews: {
  [K in ContentType]: {
    CreateFields: (create: CreateState) => ReactNode;
    EditFields: ComponentType<{
      value: EditDraftMap[K];
      onChange: (patch: Patch<EditDraftMap[K]>) => void;
    }>;
    Preview: typeof ContentDataPreview;
  };
} = {
  WORD: {
    CreateFields: (c) => (
      <WordDraftFields value={c.word} onChange={c.patchWord} />
    ),
    EditFields: WordDraftFields,
    Preview: ContentDataPreview,
  },
  DECK: {
    CreateFields: (c) => (
      <>
        <DeckDraftFields value={c.deck} onChange={c.patchDeck} />
        <DeckSensePicker
          selected={c.deckSenses}
          onAdd={c.addSense}
          onRemove={c.removeSense}
        />
      </>
    ),
    EditFields: DeckDraftFields,
    Preview: ContentDataPreview,
  },
  GRAMMAR_TOPIC: {
    CreateFields: (c) => (
      <GrammarTopicDraftFields
        value={c.grammarTopic}
        onChange={c.patchGrammarTopic}
      />
    ),
    EditFields: GrammarTopicDraftFields,
    Preview: ContentDataPreview,
  },
  GRAMMAR_LESSON: {
    CreateFields: (c) => (
      <GrammarLessonDraftFields
        value={c.grammarLesson}
        onChange={c.patchGrammarLesson}
      />
    ),
    EditFields: GrammarLessonDraftFields,
    Preview: ContentDataPreview,
  },
  QUESTION: {
    CreateFields: (c) => (
      <QuestionDraftFields value={c.question} onChange={c.patchQuestion} />
    ),
    EditFields: ({ value, onChange }) => (
      <ChoiceFields
        value={value}
        count={value.options.length}
        promptLabel={value.hasPrompt ? "Nội dung câu hỏi" : null}
        onChange={onChange}
      />
    ),
    Preview: ContentDataPreview,
  },
  QUESTION_GROUP: {
    CreateFields: (c) => (
      <QuestionGroupDraftFields
        value={c.questionGroup}
        onChange={c.patchQuestionGroup}
      />
    ),
    EditFields: GroupFields,
    Preview: ContentDataPreview,
  },
  PRACTICE_SET: {
    CreateFields: (c) => (
      <PracticeSetDraftFields
        value={c.practiceSet}
        onChange={c.patchPracticeSet}
      />
    ),
    EditFields: SetFields,
    Preview: ContentDataPreview,
  },
};
