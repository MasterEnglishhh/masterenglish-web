"use client";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/overlays/dialog";

export function AttemptLeaveDialog({
  onStay,
  onLeave,
}: {
  onStay: () => void;
  onLeave: () => void;
}) {
  return (
    <Dialog
      title="Đáp án chưa lưu xong"
      description={
        <p>
          Rời bài lúc này có thể làm mất lựa chọn chưa được máy chủ xác nhận.
          Bạn có thể ở lại để lưu hoặc thử đồng bộ lại.
        </p>
      }
      onClose={onStay}
    >
      <div className="my-5 flex flex-wrap gap-3">
        <Button type="button" variant="primary" onClick={onStay}>
          Ở lại lưu đáp án
        </Button>
        <Button type="button" variant="ghost" onClick={onLeave}>
          Rời bài luyện
        </Button>
      </div>
    </Dialog>
  );
}

export function ExamUnitPager({
  unitIndex,
  unitCount,
  nextUnansweredId,
  nextFlaggedId,
  onGoToUnit,
  onJumpToQuestion,
}: {
  unitIndex: number;
  unitCount: number;
  nextUnansweredId: string | null;
  nextFlaggedId: string | null;
  onGoToUnit: (index: number) => void;
  onJumpToQuestion: (snapshotId: string | null) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
      <Button
        type="button"
        variant="ghost"
        disabled={unitIndex <= 0}
        onClick={() => onGoToUnit(unitIndex - 1)}
      >
        ← Trước
      </Button>
      <span className="text-text-muted text-[0.85rem] tabular-nums">
        Mục {unitIndex + 1} / {unitCount} · Phím tắt: A–D chọn đáp án, ←/→
        chuyển câu, F gắn cờ
      </span>
      <div className="flex flex-wrap gap-2">
        {nextUnansweredId && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onJumpToQuestion(nextUnansweredId)}
          >
            Câu chưa làm tiếp
          </Button>
        )}
        {nextFlaggedId && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onJumpToQuestion(nextFlaggedId)}
          >
            Câu gắn cờ tiếp
          </Button>
        )}
      </div>
      <Button
        type="button"
        variant="primary"
        disabled={unitIndex >= unitCount - 1}
        onClick={() => onGoToUnit(unitIndex + 1)}
      >
        Tiếp →
      </Button>
    </div>
  );
}
