"use client";

import { ErrorState } from "@/components/shared/feedback/error-state";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/overlays/dialog";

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
      <div className="my-5 flex flex-wrap gap-3">
        <Button
          type="button"
          variant="primary"
          disabled={submitting || !savesSettled}
          onClick={onSubmit}
        >
          Xác nhận nộp bài
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={submitting}
          onClick={onClose}
        >
          Tiếp tục làm bài
        </Button>
      </div>
      {submitError && <ErrorState message={submitError} variant="inline" />}
    </Dialog>
  );
}
