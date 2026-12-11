"use client";

import { useState, type ReactNode } from "react";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useCreateContent } from "../hooks/use-create-content";
import type { ContentType } from "../model/content.model";
import { CONTENT_TYPE_OPTIONS } from "../model/content-type-registry";
import { DeckSensePicker } from "../pickers/deck-sense-picker";
import { MediaUploadCountContext } from "../pickers/media-upload-count";
import { SourceSelect } from "../pickers/source-select";
import { DeckDraftFields } from "./deck-draft-fields";
import { ADMIN_NOTE_CLASS } from "./draft-field";
import { GrammarLessonDraftFields, GrammarTopicDraftFields } from "./grammar-draft-fields";
import {
  PracticeSetDraftFields,
  QuestionDraftFields,
  QuestionGroupDraftFields,
} from "./practice-draft-fields";
import { WordDraftFields } from "./word-draft-fields";

interface CreateContentModalProps {
  onClose: () => void;
  onCreated: () => void;
}

type CreateState = ReturnType<typeof useCreateContent>;

const CREATE_FIELDS_MAP: Record<ContentType, (create: CreateState) => ReactNode> = {
  WORD: (c) => <WordDraftFields value={c.word} onChange={c.patchWord} />,
  DECK: (c) => (
    <>
      <DeckDraftFields value={c.deck} onChange={c.patchDeck} />
      <DeckSensePicker selected={c.deckSenses} onAdd={c.addSense} onRemove={c.removeSense} />
    </>
  ),
  GRAMMAR_TOPIC: (c) => (
    <GrammarTopicDraftFields value={c.grammarTopic} onChange={c.patchGrammarTopic} />
  ),
  GRAMMAR_LESSON: (c) => (
    <GrammarLessonDraftFields value={c.grammarLesson} onChange={c.patchGrammarLesson} />
  ),
  QUESTION: (c) => <QuestionDraftFields value={c.question} onChange={c.patchQuestion} />,
  QUESTION_GROUP: (c) => (
    <QuestionGroupDraftFields value={c.questionGroup} onChange={c.patchQuestionGroup} />
  ),
  PRACTICE_SET: (c) => (
    <PracticeSetDraftFields value={c.practiceSet} onChange={c.patchPracticeSet} />
  ),
};

export function CreateContentModal({ onClose, onCreated }: CreateContentModalProps) {
  const [pendingUploads, setPendingUploads] = useState(0);
  const create = useCreateContent({ onCreated, onClose });

  return (
    <Dialog
      kicker="SOẠN NỘI DUNG HỌC LIỆU MỚI"
      title="Tạo bản thảo mới"
      description={
        <p className={ADMIN_NOTE_CLASS}>
          Bản thảo tạo mới sẽ ở trạng thái Bản nháp. Sau khi lưu, bạn có thể bấm
          Thẩm định để kiểm tra hợp lệ và nộp duyệt.
        </p>
      }
      busy={create.isSubmitting || pendingUploads > 0}
      onClose={onClose}
    >
      {create.error && <ErrorState variant="inline" message={create.error} />}
      <div className="mb-4 flex flex-wrap gap-2">
        {CONTENT_TYPE_OPTIONS.map(([type, label]) => (
          <Button
            key={type}
            variant={create.contentType === type ? "lime" : "ghost"}
            size="sm"
            aria-pressed={create.contentType === type}
            disabled={create.isSubmitting}
            onClick={() => create.setContentType(type)}
          >
            {label}
          </Button>
        ))}
      </div>
      <form
        onSubmit={(event) => {
          if (pendingUploads > 0) {
            event.preventDefault();
            return;
          }
          void create.submit(event);
        }}
        className="space-y-4"
      >
        <MediaUploadCountContext.Provider value={setPendingUploads}>
          <div className="space-y-3.5">{CREATE_FIELDS_MAP[create.contentType](create)}</div>
        </MediaUploadCountContext.Provider>
        <SourceSelect value={create.sourceId} onChange={create.setSourceId} />
        <div className="flex flex-wrap justify-end gap-2.5 pt-2">
          <Button variant="ghost" size="sm" disabled={create.isSubmitting} onClick={onClose}>
            Hủy
          </Button>
          <Button
            type="submit"
            variant="lime"
            size="sm"
            disabled={create.isSubmitting || pendingUploads > 0}
          >
            {create.isSubmitting ? "Đang lưu..." : "Lưu bản thảo"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
