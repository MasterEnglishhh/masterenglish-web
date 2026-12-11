"use client";

import { useState } from "react";
import { fetchContentItems } from "../api/admin-client";
import { countByPart, moveItem, type SetItemDraft } from "../model/content-payloads.model";
import type { ContentItem } from "../model/content.model";
import { DraftField } from "../drafts/draft-field";

/** Chọn câu lẻ hoặc nhóm cho bộ đề cố định và sắp thứ tự. */
export function SetItemPicker({
  items,
  onChange,
}: {
  items: SetItemDraft[];
  onChange: (items: SetItemDraft[]) => void;
}) {
  const [type, setType] = useState<"QUESTION" | "QUESTION_GROUP">("QUESTION");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ContentItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function search() {
    setBusy(true);
    setError(null);
    const res = await fetchContentItems({
      search: query,
      contentType: type,
      status: "ALL",
      page: 1,
      pageSize: 50,
    });
    setBusy(false);
    if (!res.success) return setError(res.error.message);
    setResults(res.data.items);
  }

  return (
    <section className="admin-sense-picker" aria-label="Chọn câu cho bộ đề">
      <DraftField label="Loại cần tìm">
        <select
          className="admin-select"
          value={type}
          onChange={(event) => {
            setType(event.target.value as typeof type);
            setResults(null);
          }}
        >
          <option value="QUESTION">Câu hỏi · Part 1, 2, 5</option>
          <option value="QUESTION_GROUP">Nhóm câu hỏi · Part 3, 4, 6, 7</option>
        </select>
      </DraftField>
      <DraftField label="Tìm theo tiêu đề hoặc mã">
        <input
          type="search"
          className="field-input"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              void search();
            }
          }}
        />
      </DraftField>
      <button type="button" className="btn-ghost btn-sm" disabled={busy} onClick={() => void search()}>
        {busy ? "Đang tìm..." : "Tìm"}
      </button>
      {error && (
        <p role="alert" className="form-alert-error">
          {error}
        </p>
      )}
      {results && (
        <ul className="admin-sense-list" aria-label="Kết quả tìm câu">
          {results.length === 0 && <li>Không thấy mục phù hợp.</li>}
          {results.map((item) => (
            <li key={item.id}>
              <span>
                {item.title} <code className="admin-code">{item.code}</code>
              </span>
              <button
                type="button"
                className="btn-ghost btn-sm"
                disabled={items.some((picked) => picked.id === item.id)}
                onClick={() =>
                  onChange([
                    ...items,
                    { id: item.id, title: item.title, isGroup: item.type === "QUESTION_GROUP" },
                  ])
                }
              >
                Thêm
              </button>
            </li>
          ))}
        </ul>
      )}
      <h3 className="field-label">
        Đã chọn ({items.length}){" "}
        {countByPart(items)
          .map(([part, count]) => `· ${part}: ${count}`)
          .join(" ")}
      </h3>
      <ol className="admin-sense-list" aria-label="Thứ tự trong bộ đề">
        {items.length === 0 && <li>Chưa chọn mục nào.</li>}
        {items.map((item, index) => (
          <li key={item.id}>
            <span>
              {index + 1}. {item.title}
            </span>
            <span className="admin-tabs">
              <button
                type="button"
                className="btn-ghost btn-sm"
                aria-label={`Đưa mục ${index + 1} lên`}
                disabled={index === 0}
                onClick={() => onChange(moveItem(items, index, -1))}
              >
                ↑
              </button>
              <button
                type="button"
                className="btn-ghost btn-sm"
                aria-label={`Đưa mục ${index + 1} xuống`}
                disabled={index === items.length - 1}
                onClick={() => onChange(moveItem(items, index, 1))}
              >
                ↓
              </button>
              <button
                type="button"
                className="btn-ghost btn-sm"
                onClick={() => onChange(items.filter((picked) => picked.id !== item.id))}
              >
                Bỏ
              </button>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
