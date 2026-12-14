"use client";

import { Button } from "@/components/ui/button";
import { ADMIN_CODE_CLASS } from "../drafts/editor/draft-field";
import type { AdminValidationResult } from "../model/content.model";

const FIELD_LABELS: Record<string, string> = {
  sources: "Nguồn trích dẫn",
  topic_ids: "Chủ điểm ngữ pháp",
  explanation: "Giải thích đáp án",
  materials: "Học liệu / Media",
  members: "Danh sách thẻ từ",
  data: "Dữ liệu nội dung",
};

interface ContentValidationPanelProps {
  validation: AdminValidationResult;
  canEdit: boolean;
  editingDraft: boolean;
  hasDetail: boolean;
  currentStatus: string;
  onStartEdit: () => void;
}

export function ContentValidationPanel({
  validation,
  canEdit,
  editingDraft,
  hasDetail,
  currentStatus,
  onStartEdit,
}: ContentValidationPanelProps) {
  return (
    <div
      role="status"
      className={
        validation.valid
          ? "rounded-card-md border-mint bg-mint/45 text-success-ink border p-3.5 text-sm"
          : "rounded-card-md bg-danger-soft text-danger-ink border border-[rgba(192,57,43,0.28)] p-3.5 text-sm"
      }
    >
      <strong className="block font-extrabold">
        {validation.valid
          ? "Kiểm tra hợp lệ: Đạt chuẩn xuất bản."
          : `Phát hiện ${validation.errors.length} lỗi cần sửa:`}
      </strong>
      {!validation.valid && (
        <>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {validation.errors.map((err, i) => (
              <li key={`${err.field}-${i}`}>
                <strong>{FIELD_LABELS[err.field] ?? err.field}</strong> ·{" "}
                <code className={ADMIN_CODE_CLASS}>{err.field}</code>:{" "}
                {err.message}
              </li>
            ))}
          </ul>
          {canEdit && !editingDraft && hasDetail && (
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="ghost" size="sm" onClick={onStartEdit}>
                {currentStatus === "APPROVED"
                  ? "Mở chỗ sửa để đưa về bản nháp"
                  : "Mở chỗ sửa bản nháp"}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
