"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog } from "@/components/ui/overlays/dialog";
import type { ImportReviewAction } from "../import.model";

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
    ([, count]) => count > 0
  );

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {canSubmit && (
          <Button
            variant="ghost"
            size="sm"
            disabled={busy}
            onClick={() => onAction("submit")}
          >
            Gửi duyệt cả đợt
          </Button>
        )}
        {canApprove && (
          <Button
            variant="ghost"
            size="sm"
            disabled={busy}
            onClick={() => onAction("approve")}
          >
            Duyệt cả đợt
          </Button>
        )}
        <Button
          variant="lime"
          size="sm"
          disabled={busy}
          onClick={() => setConfirmPublish(true)}
        >
          Xuất bản cả đợt
        </Button>
        <Link
          href="/admin/content"
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          Mở Quản trị nội dung
        </Link>
      </div>
      {summaryEntries.length > 0 && (
        <div
          className="flex flex-wrap items-center gap-1.5"
          aria-label="Tổng hợp trạng thái trong trang hiện tại"
        >
          {summaryEntries.map(([status, count]) => (
            <Badge key={status} variant="neutral">
              {SUMMARY_LABELS[status] ?? status}: {count}
            </Badge>
          ))}
        </div>
      )}
      {confirmPublish && (
        <Dialog
          title="Xuất bản cả đợt import"
          description="Các nội dung trong đợt cần được duyệt và đủ nguồn trích dẫn, giải thích trước khi xuất bản cho người học."
          onClose={() => setConfirmPublish(false)}
        >
          <div className="mt-5 flex justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setConfirmPublish(false)}
            >
              Hủy
            </Button>
            <Button
              variant="lime"
              size="sm"
              disabled={busy}
              onClick={() => {
                setConfirmPublish(false);
                onAction("publish");
              }}
            >
              Xác nhận xuất bản
            </Button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
