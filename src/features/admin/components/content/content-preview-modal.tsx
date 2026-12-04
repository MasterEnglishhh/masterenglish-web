"use client";

import { useId } from "react";
import { Dialog } from "@/components/dialog";
import { useContentReview } from "../../hooks/use-content-review";
import type { ContentItem } from "../../types/content-ops";
import { ContentDataPreview } from "./content-data-preview";
import { ContentStatusBadge } from "./content-status-badge";

interface ContentPreviewModalProps {
  item: ContentItem;
  onClose: () => void;
  onReload: () => void;
}

export function ContentPreviewModal({
  item,
  onClose,
  onReload,
}: ContentPreviewModalProps) {
  const review = useContentReview(item, onReload, onClose);
  const noteId = useId();
  const reasonId = useId();
  const busy = review.isSubmitting;
  const currentStatus = review.detail?.status ?? item.status;

  return (
    <Dialog
      kicker="THẨM ĐỊNH & XUẤT BẢN NỘI DUNG"
      kickerAside={<ContentStatusBadge status={currentStatus} />}
      title={item.title}
      description={
        <p className="admin-modal-note">
          Mã: <code className="admin-code">{item.code}</code> · Module:{" "}
          {item.module} · Phiên bản: v{review.detail?.versionNo ?? item.versionNo}
        </p>
      }
      busy={busy}
      onClose={onClose}
    >
      {review.error && (
        <div role="alert" className="form-alert-error">
          {review.error}
        </div>
      )}

      <div className="admin-preview-meta">
        <strong>NỘI DUNG TỔNG QUAN</strong>
        <p className="admin-modal-note">
          {item.summary || "Chưa có tóm tắt nội dung."}
        </p>
        <div className="admin-pagination admin-preview-foot">
          <span>
            Biên soạn: <strong>{item.author}</strong>
          </span>
          <span>
            Cập nhật: {new Date(item.updatedAt).toLocaleDateString("vi-VN")}
          </span>
        </div>
      </div>

      {!review.detail && !review.error && (
        <p role="status" className="admin-modal-note">
          Đang tải nội dung chi tiết...
        </p>
      )}
      {review.detail && !review.editingDraft && (
        <ContentDataPreview data={review.detail.data} />
      )}

      {review.validation && (
        <div
          role="status"
          className={
            review.validation.valid ? "admin-preview-meta" : "form-alert-error"
          }
        >
          <strong>
            {review.validation.valid
              ? "Kiểm tra hợp lệ: Đạt chuẩn xuất bản."
              : `Phát hiện ${review.validation.errors.length} lỗi cần sửa:`}
          </strong>
          {!review.validation.valid && (
            <ul>
              {review.validation.errors.map((err, i) => (
                <li key={`${err.field}-${i}`}>
                  <code>{err.field}</code>: {err.message}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {review.editingDraft && review.detail && (
        <div className="admin-form">
          <label className="field-label">Tóm tắt thay đổi</label>
          <input
            className="field-input"
            value={review.changeSummary}
            onChange={(e) => review.setChangeSummary(e.target.value)}
          />
          <label className="field-label">Dữ liệu bản nháp (JSON)</label>
          <textarea
            className="admin-textarea"
            rows={8}
            value={review.draftJson}
            onChange={(e) => review.setDraftJson(e.target.value)}
          />
          <div className="admin-form-actions">
            <button
              type="button"
              className="btn-ghost btn-sm"
              disabled={busy}
              onClick={() => review.setEditingDraft(false)}
            >
              Hủy sửa
            </button>
            <button
              type="button"
              className="btn-lime btn-sm"
              disabled={busy}
              onClick={() => void review.saveDraftEdit()}
            >
              Lưu cập nhật nháp
            </button>
          </div>
        </div>
      )}

      {(currentStatus === "IN_REVIEW" ||
        currentStatus === "DRAFT" ||
        currentStatus === "PUBLISHED") && (
        <div>
          <label htmlFor={noteId} className="field-label">
            Ghi chú thẩm định / Lý do thay đổi:
          </label>
          <textarea
            id={noteId}
            className="admin-textarea"
            placeholder="Nhập ghi chú phản hồi hoặc lý do..."
            value={review.reviewNote}
            onChange={(e) => review.setReviewNote(e.target.value)}
          />
        </div>
      )}

      <div className="admin-form">
        <span className="admin-kicker">HÀNH ĐỘNG THEO VÒNG ĐỜI HỌC LIỆU</span>
        <div className="admin-tabs">
          {(currentStatus === "DRAFT" || currentStatus === "REJECTED") && (
            <>
              <button
                type="button"
                disabled={busy}
                className="btn-ghost btn-sm"
                onClick={() => void review.runValidate()}
              >
                Kiểm tra hợp lệ (Validate)
              </button>
              <button
                type="button"
                disabled={busy || !review.detail}
                className="btn-ghost btn-sm"
                onClick={() => review.setEditingDraft(!review.editingDraft)}
              >
                Sửa bản nháp
              </button>
            </>
          )}
          {currentStatus === "DRAFT" && (
            <button
              type="button"
              disabled={busy}
              className="btn-lime btn-sm"
              onClick={review.submitForReview}
            >
              Gửi Thẩm định (Submit)
            </button>
          )}
          {currentStatus === "IN_REVIEW" && (
            <>
              <button
                type="button"
                disabled={busy}
                className="btn-lime btn-sm"
                onClick={review.approve}
              >
                Phê duyệt (Approve)
              </button>
              <button
                type="button"
                disabled={busy}
                className="btn-danger-soft btn-sm"
                onClick={review.reject}
              >
                Từ chối (Reject)
              </button>
            </>
          )}
          {currentStatus === "APPROVED" && (
            <button
              type="button"
              disabled={busy}
              className="btn-lime btn-sm"
              onClick={review.publish}
            >
              Xuất bản chính thức (Publish)
            </button>
          )}
          {currentStatus === "PUBLISHED" && (
            <>
              <button
                type="button"
                disabled={busy}
                className="btn-lime btn-sm"
                onClick={review.createNewRevision}
              >
                Tạo bản nháp mới
              </button>
              <button
                type="button"
                disabled={busy}
                className="btn-danger-soft btn-sm"
                onClick={review.unpublish}
              >
                {review.isUnpublishing
                  ? "Xác nhận ngừng xuất bản"
                  : "Ngừng xuất bản (Unpublish)"}
              </button>
            </>
          )}
          {currentStatus !== "ARCHIVED" && (
            <button
              type="button"
              disabled={busy}
              className="btn-ghost btn-sm"
              onClick={review.archive}
            >
              {review.isArchiving ? "Xác nhận lưu trữ" : "Lưu trữ (Archive)"}
            </button>
          )}
        </div>
        {review.isUnpublishing && (
          <p role="status" className="admin-modal-note">
            Người học sẽ không còn thấy nội dung này. Bấm lần nữa để xác nhận.
          </p>
        )}
        {review.isArchiving && (
          <div>
            <label htmlFor={reasonId} className="field-label">
              Lý do lưu trữ / thu hồi nội dung:
            </label>
            <input
              id={reasonId}
              type="text"
              className="field-input"
              value={review.archiveReason}
              placeholder="Bắt buộc, được ghi vào nhật ký"
              onChange={(e) => review.setArchiveReason(e.target.value)}
            />
          </div>
        )}
      </div>

      {review.revisions.length > 0 && (
        <div className="admin-preview-meta">
          <strong>LỊCH SỬ PHIÊN BẢN ({review.revisions.length})</strong>
          <ul>
            {review.revisions.map((rev) => (
              <li key={rev.revisionId} className="admin-modal-note">
                <strong>v{rev.versionNo}</strong> · {rev.status} ·{" "}
                {new Date(rev.updatedAt).toLocaleDateString("vi-VN")}
                {rev.changeSummary ? ` — ${rev.changeSummary}` : ""}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="admin-form-actions">
        <button
          type="button"
          className="btn-ghost btn-sm"
          onClick={onClose}
        >
          Đóng
        </button>
      </div>
    </Dialog>
  );
}
