"use client";

import { useState } from "react";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/forms/input";
import { fetchContentItems } from "../api/content.api";
import {
  ADMIN_CODE_CLASS,
  ADMIN_FIELDSET_CLASS,
  ADMIN_LIST_CLASS,
  ADMIN_SELECT_CLASS,
  DraftField,
} from "../drafts/editor/draft-field";
import {
  countByPart,
  moveItem,
  type SetItemDraft,
} from "../model/content-payloads.model";
import type { ContentItem } from "../model/content.model";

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
    if (!res.ok) return setError(res.error.message);
    setResults(res.data.items);
  }

  return (
    <section className={ADMIN_FIELDSET_CLASS} aria-label="Chọn câu cho bộ đề">
      <DraftField label="Loại cần tìm">
        <select
          className={ADMIN_SELECT_CLASS}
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
        <Input
          type="search"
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
      <div>
        <Button
          variant="ghost"
          size="sm"
          disabled={busy}
          onClick={() => void search()}
        >
          {busy ? "Đang tìm..." : "Tìm"}
        </Button>
      </div>
      {error && <ErrorState variant="inline" message={error} />}
      {results && (
        <ul className={ADMIN_LIST_CLASS} aria-label="Kết quả tìm câu">
          {results.length === 0 && (
            <li className="text-text-muted">Không thấy mục phù hợp.</li>
          )}
          {results.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-2"
            >
              <span className="text-ink min-w-0">
                {item.title}{" "}
                <code className={ADMIN_CODE_CLASS}>{item.code}</code>
              </span>
              <Button
                variant="ghost"
                size="sm"
                disabled={items.some((picked) => picked.id === item.id)}
                onClick={() =>
                  onChange([
                    ...items,
                    {
                      id: item.id,
                      title: item.title,
                      isGroup: item.type === "QUESTION_GROUP",
                    },
                  ])
                }
              >
                Thêm
              </Button>
            </li>
          ))}
        </ul>
      )}
      <h3 className="text-ink m-0 text-sm font-extrabold">
        Đã chọn ({items.length}){" "}
        {countByPart(items)
          .map(([part, count]) => `· ${part}: ${count}`)
          .join(" ")}
      </h3>
      <ol className={ADMIN_LIST_CLASS} aria-label="Thứ tự trong bộ đề">
        {items.length === 0 && (
          <li className="text-text-muted">Chưa chọn mục nào.</li>
        )}
        {items.map((item, index) => (
          <li key={item.id} className="flex items-center justify-between gap-2">
            <span className="text-ink min-w-0">
              {index + 1}. {item.title}
            </span>
            <span className="flex shrink-0 flex-wrap gap-1.5">
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Đưa mục ${index + 1} lên`}
                disabled={index === 0}
                onClick={() => onChange(moveItem(items, index, -1))}
              >
                ↑
              </Button>
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Đưa mục ${index + 1} xuống`}
                disabled={index === items.length - 1}
                onClick={() => onChange(moveItem(items, index, 1))}
              >
                ↓
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  onChange(items.filter((picked) => picked.id !== item.id))
                }
              >
                Bỏ
              </Button>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
