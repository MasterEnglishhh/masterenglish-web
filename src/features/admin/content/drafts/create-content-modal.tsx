"use client";

import { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { useCreateContent } from "../hooks/use-create-content";
import type { ContentType } from "../model/content.model";
import { DeckDraftFields } from "./deck-draft-fields";
import { DeckSensePicker } from "../pickers/deck-sense-picker";
import {
  GrammarLessonDraftFields,
  GrammarTopicDraftFields,
} from "./grammar-draft-fields";
import {
  PracticeSetDraftFields,
  QuestionDraftFields,
  QuestionGroupDraftFields,
} from "./practice-draft-fields";
import { MediaUploadCountContext } from "../pickers/media-upload-count";
import { SourceSelect } from "../pickers/source-select";
import { WordDraftFields } from "./word-draft-fields";

interface CreateContentModalProps {
  onClose: () => void;
  onCreated: () => void;
}

const TYPES: readonly [ContentType, string][] = [
  ["WORD", "Từ vựng"],
  ["DECK", "Bộ thẻ"],
  ["GRAMMAR_TOPIC", "Chủ điểm ngữ pháp"],
  ["GRAMMAR_LESSON", "Bài học ngữ pháp"],
  ["QUESTION", "Câu hỏi"],
  ["QUESTION_GROUP", "Nhóm câu hỏi"],
  ["PRACTICE_SET", "Bộ đề luyện"],
];

export function CreateContentModal({
  onClose,
  onCreated,
}: CreateContentModalProps) {
  const [pendingUploads, setPendingUploads] = useState(0);
  const create = useCreateContent({ onCreated, onClose });

  return (
    <Dialog
      kicker="SOẠN NỘI DUNG HỌC LIỆU MỚI"
      title="Tạo bản thảo mới"
      description={
        <p className="admin-modal-note">
          Bản thảo tạo mới sẽ ở trạng thái Bản nháp. Sau khi lưu, bạn có thể bấm
          Thẩm định để kiểm tra hợp lệ và nộp duyệt.
        </p>
      }
      busy={create.isSubmitting || pendingUploads > 0}
      onClose={onClose}
    >
      {create.error && (
        <div role="alert" className="form-alert-error">
          {create.error}
        </div>
      )}
      <div className="admin-tabs">
        {TYPES.map(([type, label]) => (
          <button
            key={type}
            type="button"
            aria-pressed={create.contentType === type}
            disabled={create.isSubmitting}
            className={
              create.contentType === type
                ? "btn-lime btn-sm"
                : "btn-ghost btn-sm"
            }
            onClick={() => create.setContentType(type)}
          >
            {label}
          </button>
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
        className="admin-form"
      >
        {create.contentType === "WORD" && (
          <WordDraftFields value={create.word} onChange={create.patchWord} />
        )}
        {create.contentType === "DECK" && (
          <>
            <DeckDraftFields value={create.deck} onChange={create.patchDeck} />
            <DeckSensePicker
              selected={create.deckSenses}
              onAdd={create.addSense}
              onRemove={create.removeSense}
            />
          </>
        )}
        {create.contentType === "GRAMMAR_TOPIC" && (
          <GrammarTopicDraftFields
            value={create.grammarTopic}
            onChange={create.patchGrammarTopic}
          />
        )}
        {create.contentType === "GRAMMAR_LESSON" && (
          <GrammarLessonDraftFields
            value={create.grammarLesson}
            onChange={create.patchGrammarLesson}
          />
        )}
        <MediaUploadCountContext.Provider value={setPendingUploads}>
          {create.contentType === "QUESTION" && (
            <QuestionDraftFields
              value={create.question}
              onChange={create.patchQuestion}
            />
          )}
          {create.contentType === "QUESTION_GROUP" && (
            <QuestionGroupDraftFields
              value={create.questionGroup}
              onChange={create.patchQuestionGroup}
            />
          )}
        </MediaUploadCountContext.Provider>
        {create.contentType === "PRACTICE_SET" && (
          <PracticeSetDraftFields
            value={create.practiceSet}
            onChange={create.patchPracticeSet}
          />
        )}
        <SourceSelect value={create.sourceId} onChange={create.setSourceId} />
        <div className="admin-form-actions">
          <button
            type="button"
            className="btn-ghost btn-sm"
            disabled={create.isSubmitting}
            onClick={onClose}
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={create.isSubmitting || pendingUploads > 0}
            className="btn-lime btn-sm"
          >
            {create.isSubmitting ? "Đang lưu..." : "Lưu bản thảo"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
