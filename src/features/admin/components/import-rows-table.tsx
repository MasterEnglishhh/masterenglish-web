import { isRecord } from "@/lib/api-validation";
import { rowErrors, type ImportJobRowView } from "../lib/admin-import-client";

const STATUS: Record<string, string> = {
  DRAFT: "Bản nháp",
  IN_REVIEW: "Chờ duyệt",
  APPROVED: "Đã duyệt",
  REJECTED: "Yêu cầu sửa",
  PUBLISHED: "Đã xuất bản",
  RETIRED: "Đã ngừng xuất bản",
};

function text(value: unknown) {
  return typeof value === "string" ? value : "";
}

function records(value: unknown) {
  return Array.isArray(value) ? value.filter(isRecord) : [];
}

function PreviewContent({ data }: { data: Record<string, unknown> }) {
  const options = records(data.options).sort(
    (a, b) => Number(a.position) - Number(b.position)
  );
  const correct = isRecord(data.answer_key) ? data.answer_key.correctOptionId : null;
  const title = text(data.prompt) || text(data.lemma) || text(data.title);
  const explanation = text(data.explanation);
  const documents = records(data.materials).filter(
    (material) => text(material.body) || text(material.text)
  );
  return (
    <div className="admin-import-preview">
      {title && <strong>{title}</strong>}
      {documents.map((material, index) => (
        <p key={index}>{text(material.body) || text(material.text)}</p>
      ))}
      {options.length > 0 && (
        <ol type="A">
          {options.map((option, index) => (
            <li key={text(option.id) || index}>
              {text(option.body) || text(option.text)}
              {typeof correct === "string" && correct === option.id && (
                <strong> · Đáp án đúng</strong>
              )}
            </li>
          ))}
        </ol>
      )}
      {explanation && <p>{explanation}</p>}
      {records(data.senses).map((sense, index) => (
        <p key={text(sense.id) || index}>
          {[sense.part_of_speech, sense.cefr_level, sense.meaning_vi]
            .map(text)
            .filter(Boolean)
            .join(" · ")}
        </p>
      ))}
      {records(data.children).filter((child) => !child.question_id).map((child, index) => (
        <PreviewContent data={child} key={index} />
      ))}
      {!title && !explanation && !options.length && !documents.length && (
        <p>Nội dung dòng này nằm trong học liệu hoặc các câu trực thuộc.</p>
      )}
    </div>
  );
}

function ImportRowPreview({ row }: { row: ImportJobRowView }) {
  const imported = row.reviewItems ?? [];
  const statuses = Array.from(new Set(imported.map((item) => item.status)));
  if (!row.preview && !imported.length) return "—";
  return (
    <>
      {statuses.length > 0 && (
        <p className="cell-sub">{statuses.map((status) => STATUS[status] ?? status).join(" · ")}</p>
      )}
      <details className="admin-import-details">
        <summary aria-label={`Xem nội dung dòng ${row.rowNumber}`}>Xem nội dung</summary>
        {row.preview && <PreviewContent data={row.preview} />}
        {imported.map((item) => (
          <PreviewContent data={item.data} key={item.itemId} />
        ))}
      </details>
    </>
  );
}

export function ImportRowsTable({ rows }: { rows: ImportJobRowView[] }) {
  if (!rows.length) {
    return <p className="admin-modal-note">Không có dòng nào để hiển thị.</p>;
  }
  return (
    <div className="admin-table-scroll" tabIndex={0} role="region" aria-label="Nội dung trong đợt import">
      <table className="admin-table">
        <thead>
          <tr>
            <th>Dòng</th>
            <th>Khóa ngoài</th>
            <th>Trạng thái import</th>
            <th>Nội dung</th>
            <th>Chi tiết lỗi</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.rowNumber}>
              <td>{row.rowNumber}</td>
              <td className="admin-code">{row.externalKey ?? "—"}</td>
              <td><span className="admin-badge">{row.status}</span></td>
              <td><ImportRowPreview row={row} /></td>
              <td className="cell-sub">
                {rowErrors(row.errors).map((error) => `${error.field}: ${error.message}`).join("; ") || "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
