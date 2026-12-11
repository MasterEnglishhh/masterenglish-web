"use client";

import { useId } from "react";
import { Dialog } from "@/components/ui/dialog";
import { useContentReview } from "../hooks/use-content-review";
import type { ContentItem } from "../model/content.model";
import { ContentDataPreview } from "./content-data-preview";
import { ContentStatusBadge } from "./content-status-badge";
import { DraftEditor } from "../drafts/draft-editor";
import { DraftField } from "../drafts/draft-field";
import { SourceSelect } from "../pickers/source-select";

interface ContentPreviewModalProps {
  item: ContentItem;
  onClose: () => void;
  onReload: () => void;
}

const FIELD_LABELS: Record<string, string> = {
  sources: "Nguồn trích dẫn",
  topic_ids: "Chủ điểm ngữ pháp",
  explanation: "Giải thích đáp án",
  materials: "Học liệu / Media",
  members: "Danh sách thẻ từ",
  data: "Dữ liệu nội dung",
};

const REVISION_STATUS_LABELS: Record<string, string> = {
  DRAFT: "Bản nháp",
  IN_REVIEW: "Chờ thẩm định",
  APPROVED: "Đã duyệt",
  REJECTED: "Bị từ chối",
  PUBLISHED: "Đã xuất bản",
  ARCHIVED: "Lưu trữ",
};

const MODULE_LABELS: Record<string, string> = {
  VOCABULARY: "Từ vựng",
  GRAMMAR: "Ngữ pháp",
  PRACTICE: "Luyện tập",
  TOEIC: "TOEIC",
};

function fieldLabel(field: string): string {
  return FIELD_LABELS[field] ?? field;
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

  const canEdit =
    currentStatus === "DRAFT" ||
    currentStatus === "REJECTED" ||
    currentStatus === "APPROVED";
  const publishReadyLabel = review.validation
    ? review.validation.valid
      ? "Đủ điều kiện xuất bản"
      : "Chưa đủ điều kiện xuất bản"
    : null;

  return (
    <Dialog
      kicker="THẨM ĐỊNH & XUẤT BẢN NỘI DUNG"
      kickerAside={
        <div className="admin-tabs">
          <ContentStatusBadge status={currentStatus} />
          {publishReadyLabel && (
            <span
              className={`admin-badge ${
                review.validation?.valid ? "badge-published" : "badge-locked"
              }`}
            >
              {publishReadyLabel}
            </span>
          )}
        </div>
      }
      title={item.title}
      description={
        <p className="admin-modal-note">
          Mã: <code className="admin-code">{item.code}</code> · Phân hệ:{" "}
          {MODULE_LABELS[item.module] ?? item.module} · Phiên bản: v
          {review.detail?.versionNo ?? item.versionNo}
        </p>
      }
      busy={busy}
      onClose={onClose}
    >
      {review.error && review.error !== review.publishError && (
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
            <>
              <ul>
                {review.validation.errors.map((err, i) => (
                  <li key={`${err.field}-${i}`}>
                    <strong>{fieldLabel(err.field)}</strong> ·{" "}
                    <code className="admin-code">{err.field}</code>:{" "}
                    {err.message}
                  </li>
                ))}
              </ul>
              {canEdit && review.detail && !review.editingDraft && (
                <div className="admin-tabs">
                  <button
                    type="button"
                    disabled={busy}
                    className="btn-ghost btn-sm"
                    onClick={() => review.setEditingDraft(true)}
                  >
                    {currentStatus === "APPROVED"
                      ? "Mở chỗ sửa để đưa về bản nháp"
                      : "Mở chỗ sửa bản nháp"}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {review.editingDraft && review.detail && (
        <>
          {currentStatus === "APPROVED" && (
            <p role="status" className="admin-notice">
              Lưu thay đổi sẽ đưa phiên bản đã duyệt về Bản nháp; bạn cần gửi duyệt và duyệt lại trước khi xuất bản.
            </p>
          )}
          <SourceSelect
            value={review.draftSourceIds[0] ?? ""}
            onChange={(id) => {
              const rest = review.draftSourceIds.slice(1).filter((sid) => sid !== id);
              review.setDraftSourceIds(id ? [id, ...rest] : rest);
            }}
          />
          {review.draftSourceIds.length > 1 && (
            <p className="admin-card-note">
              Bản nháp đang gắn thêm {review.draftSourceIds.length - 1} nguồn trích dẫn khác (được giữ nguyên khi lưu).
            </p>
          )}
          <DraftField label="Tóm tắt thay đổi">
            <input
              className="field-input"
              value={review.changeSummary}
              onChange={(e) => review.setChangeSummary(e.target.value)}
            />
          </DraftField>
          <DraftEditor
            key={review.detail.revisionId}
            type={item.type}
            data={review.detail.data}
            busy={busy}
            onSave={(data) => void review.saveDraft(data)}
            onCancel={() => review.setEditingDraft(false)}
          />
        </>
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
          {canEdit && (
            <>
              <button
                type="button"
                disabled={busy}
                className="btn-ghost btn-sm"
                onClick={() => void review.runValidate()}
              >
                Kiểm tra hợp lệ
              </button>
              <button
                type="button"
                disabled={busy || !review.detail}
                className="btn-ghost btn-sm"
                onClick={() => review.setEditingDraft(!review.editingDraft)}
              >
                {currentStatus === "APPROVED" ? "Sửa và gửi duyệt lại" : "Sửa bản nháp"}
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
              Gửi thẩm định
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
                Phê duyệt
              </button>
              <button
                type="button"
                disabled={busy}
                className="btn-danger-soft btn-sm"
                onClick={review.reject}
              >
                Từ chối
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
              Xuất bản chính thức
            </button>
          )}
          {review.publishError && (
            <p role="alert" className="form-alert-error">
              Không thể xuất bản: {review.publishError}
            </p>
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
                  : "Ngừng xuất bản"}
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
              {review.isArchiving ? "Xác nhận lưu trữ" : "Lưu trữ"}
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
          <strong>LỊCH SỬ PHIÊN BẢN · {review.revisions.length}</strong>
          <ul>
            {review.revisions.map((rev) => (
              <li key={rev.revisionId} className="admin-modal-note">
                <strong>v{rev.versionNo}</strong> ·{" "}
                {REVISION_STATUS_LABELS[rev.status] ?? rev.status} ·{" "}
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
