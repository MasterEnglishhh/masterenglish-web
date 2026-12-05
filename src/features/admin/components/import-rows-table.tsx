"use client";

import { useState } from "react";
import {
  rowErrors,
  type ImportJobRowView,
  type ImportReviewItem,
  type ImportRowIssue,
} from "../lib/admin-import-client";
import { ImportRowPreview } from "./import-row-preview";

type RowQuickFilter = "ALL" | "BLOCKING" | "PUBLISH_WARNINGS" | "READY";

const FIELD_LABELS: Record<string, string> = {
  external_key: "Mã định danh (external_key)",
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
  lemma: "Từ vựng (lemma)",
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
    return (
      <span className="admin-badge badge-published">
        Sẵn sàng tạo nháp &amp; xuất bản
      </span>
    );
  }

  return (
    <div className="admin-import-diagnostics">
      {blocking.length > 0 && (
        <div className="admin-import-issue-box">
          <strong className="admin-import-box-title">
            Lỗi chặn tạo bản nháp ({blocking.length})
          </strong>
          <ul className="admin-import-issue-list">
            {blocking.map((err, idx) => (
              <li key={`${err.field}-${idx}`}>
                <strong>{FIELD_LABELS[err.field] ?? err.field}:</strong>{" "}
                {err.message}
                <p className="cell-sub">{defaultBlockingHint(err.field)}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {warnings.length > 0 && (
        <div className="admin-import-warning-box">
          <strong className="admin-import-box-title">
            Cảnh báo trước khi xuất bản ({warnings.length})
          </strong>
          <ul className="admin-import-warning-list">
            {warnings.map((issue, idx) => (
              <li key={`${issue.field}-${idx}`}>
                <strong>{FIELD_LABELS[issue.field] ?? issue.field}:</strong>{" "}
                {issue.message}
                {issue.hint && <p className="cell-sub">{issue.hint}</p>}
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

  if (!rows.length) {
    return <p className="admin-modal-note">Không có dòng nào để hiển thị.</p>;
  }

  const blockingCount = rows.filter(hasBlockingError).length;
  const warningCount = rows.filter(
    (r) => !hasBlockingError(r) && publishWarnings(r).length > 0,
  ).length;
  const readyCount = rows.filter(
    (r) => !hasBlockingError(r) && publishWarnings(r).length === 0,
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
    <div className="admin-import-rows-wrap">
      <div className="admin-tabs" role="group" aria-label="Lọc nhanh theo loại vấn đề">
        <button
          type="button"
          className={quickFilter === "ALL" ? "btn-primary btn-sm" : "btn-ghost btn-sm"}
          onClick={() => setQuickFilter("ALL")}
        >
          Tất cả ({rows.length})
        </button>
        <button
          type="button"
          className={quickFilter === "BLOCKING" ? "btn-primary btn-sm" : "btn-ghost btn-sm"}
          onClick={() => setQuickFilter("BLOCKING")}
        >
          Lỗi chặn tạo nháp ({blockingCount})
        </button>
        <button
          type="button"
          className={
            quickFilter === "PUBLISH_WARNINGS" ? "btn-primary btn-sm" : "btn-ghost btn-sm"
          }
          onClick={() => setQuickFilter("PUBLISH_WARNINGS")}
        >
          Cảnh báo xuất bản ({warningCount})
        </button>
        <button
          type="button"
          className={quickFilter === "READY" ? "btn-primary btn-sm" : "btn-ghost btn-sm"}
          onClick={() => setQuickFilter("READY")}
        >
          Sẵn sàng ({readyCount})
        </button>
      </div>

      {filtered.length === 0 ? (
        <p className="admin-modal-note">Không có dòng nào khớp bộ lọc đã chọn.</p>
      ) : (
        <div
          className="admin-table-scroll"
          tabIndex={0}
          role="region"
          aria-label="Nội dung trong đợt import"
        >
          <table className="admin-table">
            <thead>
              <tr>
                <th>Dòng</th>
                <th>Khóa ngoài</th>
                <th>Trạng thái</th>
                <th>Nội dung &amp; Thao tác</th>
                <th>Kiểm tra lỗi &amp; Xuất bản</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={row.rowNumber}>
                  <td>{row.rowNumber}</td>
                  <td className="admin-code">{row.externalKey ?? "—"}</td>
                  <td>
                    <span className="admin-badge">
                      {ROW_STATUS_LABELS[row.status] ?? row.status}
                    </span>
                  </td>
                  <td>
                    <ImportRowPreview row={row} onInspectItem={onInspectItem} />
                  </td>
                  <td>
                    <RowDiagnosticCell row={row} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
