"use client";

import { ErrorState } from "@/components/shared/feedback/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/overlays/dialog";
import { Input } from "@/components/ui/forms/input";
import {
  MODULE_LABELS,
  REVISION_STATUS_LABELS,
} from "../../../shared/labels.model";
import { DraftEditor } from "../../drafts/editor/draft-editor";
import {
  ADMIN_CODE_CLASS,
  ADMIN_NOTE_CLASS,
  DraftField,
} from "../../drafts/editor/draft-field";
import { useContentReview } from "../../hooks/use-content-review";
import type { ContentItem } from "../../model/content.model";
import { SourceSelect } from "../../pickers/source-select";
import { contentViews } from "../../drafts/editor/content-views";
import { ContentReviewActions } from "../content-review-actions";
import { ContentStatusBadge } from "../content-status-badge";
import { ContentValidationPanel } from "../content-validation-panel";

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
  const { Preview } = contentViews[item.type];
  const review = useContentReview(item, onReload, onClose);
  const busy = review.isSubmitting;
  const currentStatus = review.detail?.status ?? item.status;
  const canEdit =
    currentStatus === "DRAFT" ||
    currentStatus === "REJECTED" ||
    currentStatus === "APPROVED";

  return (
    <Dialog
      kicker="THẨM ĐỊNH & XUẤT BẢN NỘI DUNG"
      kickerAside={
        <div className="flex flex-wrap items-center gap-2">
          <ContentStatusBadge status={currentStatus} />
          {review.validation && (
            <Badge variant={review.validation.valid ? "lime" : "danger"}>
              {review.validation.valid
                ? "Đủ điều kiện xuất bản"
                : "Chưa đủ điều kiện xuất bản"}
            </Badge>
          )}
        </div>
      }
      title={item.title}
      description={
        <p className={ADMIN_NOTE_CLASS}>
          Mã: <code className={ADMIN_CODE_CLASS}>{item.code}</code> · Phân hệ:{" "}
          {MODULE_LABELS[item.module] ?? item.module} · Phiên bản: v
          {review.detail?.versionNo ?? item.versionNo}
        </p>
      }
      busy={busy}
      onClose={onClose}
    >
      <div className="space-y-4">
        {review.error && review.error !== review.publishError && (
          <ErrorState variant="inline" message={review.error} />
        )}

        <div className="rounded-card-md space-y-1.5 border border-[var(--glass-line)] bg-white/80 p-3.5 text-sm">
          <strong className="text-indigo-deep block text-xs font-extrabold tracking-wide uppercase">
            NỘI DUNG TỔNG QUAN
          </strong>
          <p className={ADMIN_NOTE_CLASS}>
            {item.summary || "Chưa có tóm tắt nội dung."}
          </p>
          <div className="text-text-muted flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
            <span>
              Biên soạn: <strong className="text-ink">{item.author}</strong>
            </span>
            <span>
              Cập nhật: {new Date(item.updatedAt).toLocaleDateString("vi-VN")}
            </span>
          </div>
        </div>

        {!review.detail && !review.error && (
          <p role="status" className={ADMIN_NOTE_CLASS}>
            Đang tải nội dung chi tiết...
          </p>
        )}
        {review.detail && !review.editingDraft && (
          <Preview data={review.detail.data} />
        )}

        {review.validation && (
          <ContentValidationPanel
            validation={review.validation}
            canEdit={canEdit}
            editingDraft={review.editingDraft}
            hasDetail={Boolean(review.detail)}
            currentStatus={currentStatus}
            onStartEdit={() => review.setEditingDraft(true)}
          />
        )}

        {review.editingDraft && review.detail && (
          <div className="space-y-3.5">
            {currentStatus === "APPROVED" && (
              <p
                role="status"
                className="rounded-card-sm border-lavender-line bg-lavender-wash text-indigo-deep border px-3.5 py-2.5 text-xs font-semibold"
              >
                Lưu thay đổi sẽ đưa phiên bản đã duyệt về Bản nháp; bạn cần gửi
                duyệt và duyệt lại trước khi xuất bản.
              </p>
            )}
            <SourceSelect
              value={review.draftSourceIds[0] ?? ""}
              onChange={(id) => {
                const rest = review.draftSourceIds
                  .slice(1)
                  .filter((sid) => sid !== id);
                review.setDraftSourceIds(id ? [id, ...rest] : rest);
              }}
            />
            {review.draftSourceIds.length > 1 && (
              <p className={ADMIN_NOTE_CLASS}>
                Bản nháp đang gắn thêm {review.draftSourceIds.length - 1} nguồn
                trích dẫn khác (được giữ nguyên khi lưu).
              </p>
            )}
            <DraftField label="Tóm tắt thay đổi">
              <Input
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
          </div>
        )}

        <ContentReviewActions
          currentStatus={currentStatus}
          canEdit={canEdit}
          busy={busy}
          review={review}
        />

        {review.revisions.length > 0 && (
          <div className="rounded-card-md space-y-2 border border-[var(--glass-line)] bg-white/80 p-3.5 text-sm">
            <strong className="text-indigo-deep block text-xs font-extrabold tracking-wide uppercase">
              LỊCH SỬ PHIÊN BẢN · {review.revisions.length}
            </strong>
            <ul className="m-0 list-disc space-y-1 pl-5">
              {review.revisions.map((rev) => (
                <li key={rev.revisionId} className={ADMIN_NOTE_CLASS}>
                  <strong className="text-ink">v{rev.versionNo}</strong> ·{" "}
                  {REVISION_STATUS_LABELS[rev.status] ?? rev.status} ·{" "}
                  {new Date(rev.updatedAt).toLocaleDateString("vi-VN")}
                  {rev.changeSummary ? ` — ${rev.changeSummary}` : ""}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Đóng
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
