"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-display/data-table";
import { ImportRowPreview } from "./import-row-preview";
import {
  rowErrors,
  type ImportJobRowView,
  type ImportReviewItem,
  type ImportRowIssue,
} from "../import.model";

type RowQuickFilter = "ALL" | "BLOCKING" | "PUBLISH_WARNINGS" | "READY";

const FIELD_LABELS: Record<string, string> = {
  external_key: "Mã định danh",
  source_id: "Nguồn trích dẫn",
  category: "Phân hệ",
  part_number: "Part TOEIC",
  prompt: "Câu hỏi / Đề bài",
  options: "Phương án A–D",
  answer_key: "Đáp án đúng",
  explanation: "Giải thích đáp án",
  materials: "Tài liệu / Media",
  children: "Danh sách câu con",
  blank_key: "Vị trí ô trống Part 6",
  title: "Tiêu đề nhóm",
  group_type: "Loại nhóm",
  topic_ids: "Chủ điểm ngữ pháp",
  lemma: "Từ vựng",
  partOfSpeech: "Từ loại",
  cefrLevel: "Trình độ CEFR",
  meaningVi: "Nghĩa tiếng Việt",
  sourceId: "Nguồn trích dẫn",
};

const ROW_STATUS_LABELS: Record<string, string> = {
  VALID: "Hợp lệ",
  INVALID: "Lỗi cấu trúc",
  SUCCESS: "Đã tạo nháp",
  FAILED: "Tạo nháp lỗi",
  PENDING: "Đang chờ",
  SKIPPED: "Bỏ qua",
};

function defaultBlockingHint(field: string): string {
  switch (field) {
    case "blank_key":
      return "Kiểm tra số thứ tự {{blank:b1}}..{{blank:b4}} trong đoạn văn trùng với blank_key của 4 câu con.";
    case "materials":
      return "Kiểm tra lại tên tệp đã tải lên Thư viện Media hoặc bổ sung mô tả ảnh / thời lượng audio.";
    case "source_id":
    case "sourceId":
      return "Chọn một Nguồn trích dẫn đang hoạt động ở Bước 1 hoặc sửa lại UUID trong tệp.";
    case "explanation":
      return "Bổ sung lời giải thích ngắn gọn cho đáp án đúng.";
    default:
      return "Kiểm tra lại định dạng trường này trong tệp mẫu rồi tải lên lại.";
  }
}

function hasBlockingError(row: ImportJobRowView): boolean {
  return (
    row.status === "INVALID" ||
    row.status === "FAILED" ||
    rowErrors(row.errors).length > 0
  );
}

function publishWarnings(row: ImportJobRowView): ImportRowIssue[] {
  return row.publishIssues ?? [];
}

function RowDiagnosticCell({ row }: { row: ImportJobRowView }) {
  const blocking = rowErrors(row.errors);
  const warnings = publishWarnings(row);

  if (blocking.length === 0 && warnings.length === 0) {
    return <Badge variant="success">Sẵn sàng tạo nháp &amp; xuất bản</Badge>;
  }

  return (
    <div className="space-y-2 text-xs">
      {blocking.length > 0 && (
        <div className="rounded-card-sm bg-danger-soft/55 border border-[rgba(192,57,43,0.25)] p-2.5">
          <strong className="text-danger-ink block">
            Lỗi chặn tạo bản nháp ({blocking.length})
          </strong>
          <ul className="text-ink mt-1 list-disc space-y-1 pl-4">
            {blocking.map((err, idx) => (
              <li key={`${err.field}-${idx}`}>
                <strong>{FIELD_LABELS[err.field] ?? err.field}:</strong>{" "}
                {err.message}
                <p className="text-text-muted">
                  {defaultBlockingHint(err.field)}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {warnings.length > 0 && (
        <div className="rounded-card-sm bg-warning-soft/70 border border-amber-300/70 p-2.5">
          <strong className="text-warning-ink block">
            Cảnh báo trước khi xuất bản ({warnings.length})
          </strong>
          <ul className="text-ink mt-1 list-disc space-y-1 pl-4">
            {warnings.map((issue, idx) => (
              <li key={`${issue.field}-${idx}`}>
                <strong>{FIELD_LABELS[issue.field] ?? issue.field}:</strong>{" "}
                {issue.message}
                {issue.hint && <p className="text-text-muted">{issue.hint}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function ImportRowsTable({
  rows,
  onInspectItem,
}: {
  rows: ImportJobRowView[];
  onInspectItem?: (item: ImportReviewItem, row: ImportJobRowView) => void;
}) {
  const [quickFilter, setQuickFilter] = useState<RowQuickFilter>("ALL");

  const columns = useMemo<ColumnDef<ImportJobRowView, unknown>[]>(
    () => [
      { accessorKey: "rowNumber", header: "Dòng" },
      {
        id: "externalKey",
        header: "Khóa ngoài",
        cell: ({ row }) => (
          <span className="text-indigo-deep font-mono text-xs">
            {row.original.externalKey ?? "—"}
          </span>
        ),
      },
      {
        id: "status",
        header: "Trạng thái",
        cell: ({ row }) => (
          <Badge variant="neutral">
            {ROW_STATUS_LABELS[row.original.status] ?? row.original.status}
          </Badge>
        ),
      },
      {
        id: "preview",
        header: "Nội dung & Thao tác",
        cell: ({ row }) => (
          <ImportRowPreview row={row.original} onInspectItem={onInspectItem} />
        ),
      },
      {
        id: "diagnostics",
        header: "Kiểm tra lỗi & Xuất bản",
        cell: ({ row }) => <RowDiagnosticCell row={row.original} />,
      },
    ],
    [onInspectItem]
  );

  if (!rows.length) {
    return (
      <p className="text-text-muted text-sm">Không có dòng nào để hiển thị.</p>
    );
  }

  const blockingCount = rows.filter(hasBlockingError).length;
  const warningCount = rows.filter(
    (r) => !hasBlockingError(r) && publishWarnings(r).length > 0
  ).length;
  const readyCount = rows.filter(
    (r) => !hasBlockingError(r) && publishWarnings(r).length === 0
  ).length;

  const filtered = rows.filter((row) => {
    if (quickFilter === "BLOCKING") return hasBlockingError(row);
    if (quickFilter === "PUBLISH_WARNINGS") {
      return !hasBlockingError(row) && publishWarnings(row).length > 0;
    }
    if (quickFilter === "READY") {
      return !hasBlockingError(row) && publishWarnings(row).length === 0;
    }
    return true;
  });

  return (
    <div className="space-y-3">
      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Lọc nhanh theo loại vấn đề"
      >
        <Button
          variant={quickFilter === "ALL" ? "primary" : "ghost"}
          size="sm"
          onClick={() => setQuickFilter("ALL")}
        >
          Tất cả ({rows.length})
        </Button>
        <Button
          variant={quickFilter === "BLOCKING" ? "primary" : "ghost"}
          size="sm"
          onClick={() => setQuickFilter("BLOCKING")}
        >
          Lỗi chặn tạo nháp ({blockingCount})
        </Button>
        <Button
          variant={quickFilter === "PUBLISH_WARNINGS" ? "primary" : "ghost"}
          size="sm"
          onClick={() => setQuickFilter("PUBLISH_WARNINGS")}
        >
          Cảnh báo xuất bản ({warningCount})
        </Button>
        <Button
          variant={quickFilter === "READY" ? "primary" : "ghost"}
          size="sm"
          onClick={() => setQuickFilter("READY")}
        >
          Sẵn sàng ({readyCount})
        </Button>
      </div>

      {filtered.length === 0 ? (
        <p className="text-text-muted text-sm">
          Không có dòng nào khớp bộ lọc đã chọn.
        </p>
      ) : (
        <DataTable
          label="Nội dung trong đợt import"
          data={filtered}
          columns={columns}
          getRowId={(r) => String(r.rowNumber)}
        />
      )}
    </div>
  );
}
