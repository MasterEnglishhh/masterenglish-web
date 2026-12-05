"use client";

import { useState } from "react";
import Link from "next/link";
import { Dialog } from "@/components/dialog";
import type { ImportReviewAction } from "../lib/admin-import-client";

const SUMMARY_LABELS: Record<string, string> = {
  DRAFT: "Bản nháp",
  IN_REVIEW: "Chờ duyệt",
  APPROVED: "Đã duyệt",
  REJECTED: "Yêu cầu sửa",
  PUBLISHED: "Đã xuất bản",
};

export function ImportReviewActions({
  busy,
  canSubmit,
  canApprove,
  statusCounts,
  onAction,
}: {
  busy: boolean;
  canSubmit: boolean;
  canApprove: boolean;
  statusCounts?: Record<string, number>;
  onAction: (action: ImportReviewAction) => void;
}) {
  const [confirmPublish, setConfirmPublish] = useState(false);
  const summaryEntries = Object.entries(statusCounts ?? {}).filter(
    ([, count]) => count > 0,
  );

  return (
    <div className="admin-import-review-actions">
      <div className="admin-tabs">
        {canSubmit && (
          <button
            type="button"
            className="btn-ghost btn-sm"
            disabled={busy}
            onClick={() => onAction("submit")}
          >
            Gửi duyệt cả đợt
          </button>
        )}
        {canApprove && (
          <button
            type="button"
            className="btn-ghost btn-sm"
            disabled={busy}
            onClick={() => onAction("approve")}
          >
            Duyệt cả đợt
          </button>
        )}
        <button
          type="button"
          className="btn-lime btn-sm"
          disabled={busy}
          onClick={() => setConfirmPublish(true)}
        >
          Xuất bản cả đợt
        </button>
        <Link href="/admin/content" className="btn-ghost btn-sm">
          Mở Quản trị nội dung
        </Link>
      </div>
      {summaryEntries.length > 0 && (
        <div className="admin-tabs" aria-label="Tổng hợp trạng thái trong trang hiện tại">
          {summaryEntries.map(([status, count]) => (
            <span key={status} className="admin-badge">
              {SUMMARY_LABELS[status] ?? status}: {count}
            </span>
          ))}
        </div>
      )}
      {confirmPublish && (
        <Dialog
          title="Xuất bản cả đợt import"
          description="Các nội dung trong đợt cần được duyệt và đủ nguồn trích dẫn, giải thích (hoặc chủ điểm Ngữ pháp) trước khi xuất bản cho người học."
          onClose={() => setConfirmPublish(false)}
        >
          <div className="admin-form-actions">
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => setConfirmPublish(false)}
            >
              Hủy
            </button>
            <button
              type="button"
              className="btn-lime btn-sm"
              disabled={busy}
              onClick={() => {
                setConfirmPublish(false);
                onAction("publish");
              }}
            >
              Xác nhận xuất bản
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
