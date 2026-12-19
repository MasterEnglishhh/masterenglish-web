"use client";

import { Button } from "@/components/ui/button";
import { ImportItemCard } from "../../shared/item-preview";
import type { ImportJobRowView, ImportReviewItem } from "../import.model";

const TYPE_LABELS: Record<string, string> = {
  QUESTION: "Câu hỏi",
  QUESTION_GROUP: "Nhóm câu hỏi",
  PRACTICE_SET: "Bộ đề luyện",
  WORD: "Từ vựng",
};

export function ImportRowPreview({
  row,
  onInspectItem,
}: {
  row: ImportJobRowView;
  onInspectItem?: (item: ImportReviewItem, row: ImportJobRowView) => void;
}) {
  const imported = row.reviewItems ?? [];
  if (!row.preview && !imported.length) {
    return <span className="text-text-muted text-xs">—</span>;
  }

  return (
    <div className="space-y-3">
      {row.preview && !imported.length && <ImportItemCard data={row.preview} />}
      {imported.map((item, idx) => (
        <div
          key={item.itemId}
          className="rounded-card-sm border-border-subtle space-y-2 border bg-white/85 p-3"
        >
          <ImportItemCard
            data={item.data}
            headerLabel={
              imported.length > 1
                ? `${TYPE_LABELS[item.contentType ?? ""] ?? "Mục"} #${idx + 1}`
                : TYPE_LABELS[item.contentType ?? ""]
            }
            status={item.status}
          />
          {onInspectItem && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onInspectItem(item, row)}
            >
              Xem / Sửa bản nháp
            </Button>
          )}
        </div>
      ))}
    </div>
  );
}
