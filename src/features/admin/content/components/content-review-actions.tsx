"use client";

import { useId } from "react";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/forms/input";
import { Textarea } from "@/components/ui/forms/textarea";
import { ADMIN_NOTE_CLASS } from "../drafts/draft-field";
import type { useContentReview } from "../hooks/use-content-review";
import type { ContentRevisionStatus } from "../model/content.model";

interface ContentReviewActionsProps {
  currentStatus: ContentRevisionStatus;
  canEdit: boolean;
  busy: boolean;
  review: ReturnType<typeof useContentReview>;
}

export function ContentReviewActions({
  currentStatus,
  canEdit,
  busy,
  review,
}: ContentReviewActionsProps) {
  const noteId = useId();
  const reasonId = useId();

  return (
    <div className="space-y-4">
      {(currentStatus === "IN_REVIEW" ||
        currentStatus === "DRAFT" ||
        currentStatus === "PUBLISHED") && (
        <div>
          <label htmlFor={noteId} className="mb-1.5 block text-sm font-extrabold text-ink">
            Ghi chú thẩm định / Lý do thay đổi:
          </label>
          <Textarea
            id={noteId}
            placeholder="Nhập ghi chú phản hồi hoặc lý do..."
            value={review.reviewNote}
            onChange={(e) => review.setReviewNote(e.target.value)}
          />
        </div>
      )}

      <div className="space-y-3 rounded-card-md border border-[var(--glass-line)] bg-white/80 p-4">
        <span className="block text-xs font-extrabold tracking-[0.14em] text-indigo-deep uppercase">
          HÀNH ĐỘNG THEO VÒNG ĐỜI HỌC LIỆU
        </span>
        <div className="flex flex-wrap gap-2">
          {canEdit && (
            <>
              <Button variant="ghost" size="sm" disabled={busy} onClick={() => void review.runValidate()}>
                Kiểm tra hợp lệ
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={busy || !review.detail}
                onClick={() => review.setEditingDraft(!review.editingDraft)}
              >
                {currentStatus === "APPROVED" ? "Sửa và gửi duyệt lại" : "Sửa bản nháp"}
              </Button>
            </>
          )}
          {currentStatus === "DRAFT" && (
            <Button variant="lime" size="sm" disabled={busy} onClick={review.submitForReview}>
              Gửi thẩm định
            </Button>
          )}
          {currentStatus === "IN_REVIEW" && (
            <>
              <Button variant="lime" size="sm" disabled={busy} onClick={review.approve}>
                Phê duyệt
              </Button>
              <Button variant="danger" size="sm" disabled={busy} onClick={review.reject}>
                Từ chối
              </Button>
            </>
          )}
          {currentStatus === "APPROVED" && (
            <Button variant="lime" size="sm" disabled={busy} onClick={review.publish}>
              Xuất bản chính thức
            </Button>
          )}
          {currentStatus === "PUBLISHED" && (
            <>
              <Button variant="lime" size="sm" disabled={busy} onClick={review.createNewRevision}>
                Tạo bản nháp mới
              </Button>
              <Button variant="danger" size="sm" disabled={busy} onClick={review.unpublish}>
                {review.isUnpublishing ? "Xác nhận ngừng xuất bản" : "Ngừng xuất bản"}
              </Button>
            </>
          )}
          {currentStatus !== "ARCHIVED" && (
            <Button variant="ghost" size="sm" disabled={busy} onClick={review.archive}>
              {review.isArchiving ? "Xác nhận lưu trữ" : "Lưu trữ"}
            </Button>
          )}
        </div>
        {review.publishError && (
          <ErrorState variant="inline" message={`Không thể xuất bản: ${review.publishError}`} />
        )}
        {review.isUnpublishing && (
          <p role="status" className={ADMIN_NOTE_CLASS}>
            Người học sẽ không còn thấy nội dung này. Bấm lần nữa để xác nhận.
          </p>
        )}
        {review.isArchiving && (
          <div>
            <label htmlFor={reasonId} className="mb-1.5 block text-sm font-extrabold text-ink">
              Lý do lưu trữ / thu hồi nội dung:
            </label>
            <Input
              id={reasonId}
              type="text"
              value={review.archiveReason}
              placeholder="Bắt buộc, được ghi vào nhật ký"
              onChange={(e) => review.setArchiveReason(e.target.value)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
