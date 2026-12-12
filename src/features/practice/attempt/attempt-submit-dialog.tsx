"use client";

import { Dialog } from "@/components/ui/dialog";
import { ErrorState } from "@/components/shared/error-state";

export function SubmitAttemptDialog({
  answered,
  totalCount,
  submitting,
  savesSettled,
  submitError,
  onClose,
  onSubmit,
}: {
  answered: number;
  totalCount: number;
  submitting: boolean;
  savesSettled: boolean;
  submitError: string | null;
  onClose: () => void;
  onSubmit: () => void;
}) {
  return (
    <Dialog
      title="Nộp bài luyện?"
      busy={submitting}
      onClose={onClose}
      description={
        <p>
          Bạn đã chọn {answered}/{totalCount} câu.
          {answered < totalCount
            ? ` Còn ${totalCount - answered} câu chưa trả lời.`
            : ""}{" "}
          Sau khi nộp, đáp án được khóa để xem lại kết quả.
        </p>
      }
    >
      <div className="study-actions">
        <button
          className="btn-primary"
          disabled={submitting || !savesSettled}
          onClick={onSubmit}
        >
          Xác nhận nộp bài
        </button>
        <button
          className="btn-ghost"
          disabled={submitting}
          onClick={onClose}
        >
          Tiếp tục làm bài
        </button>
      </div>
      {submitError && <ErrorState message={submitError} variant="inline" />}
    </Dialog>
  );
}
