"use client";

import { ErrorState } from "@/components/shared/feedback/error-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/forms/input";
import { useDeckSenseSearch } from "../hooks/use-deck-senses";
import type { PublishedSense } from "../api/content-lookup.api";
import {
  ADMIN_FIELDSET_CLASS,
  ADMIN_LIST_CLASS,
  DraftField,
} from "../drafts/editor/draft-field";

const label = (sense: PublishedSense) =>
  `${sense.lemma} (${sense.partOfSpeech}, ${sense.cefrLevel}) — ${sense.meaningVi}`;

/** Chọn các nghĩa từ đã xuất bản làm thẻ của bộ: tìm theo từ rồi bấm Thêm. */
export function DeckSensePicker({
  selected,
  onAdd,
  onRemove,
}: {
  selected: PublishedSense[];
  onAdd: (sense: PublishedSense) => void;
  onRemove: (senseId: string) => void;
}) {
  const { query, setQuery, results, isSearching, error, search } =
    useDeckSenseSearch();
  return (
    <section className={ADMIN_FIELDSET_CLASS} aria-label="Chọn thẻ cho bộ">
      <DraftField label="Tìm từ đã xuất bản *">
        <Input
          type="search"
          placeholder="Gõ một từ rồi bấm Tìm"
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
          disabled={isSearching || !query.trim()}
          onClick={() => void search()}
        >
          {isSearching ? "Đang tìm..." : "Tìm"}
        </Button>
      </div>
      {error && <ErrorState variant="inline" message={error} />}
      {results && (
        <ul className={ADMIN_LIST_CLASS} aria-label="Kết quả tìm">
          {results.length === 0 && (
            <li className="text-text-muted">
              Không thấy từ đã xuất bản phù hợp.
            </li>
          )}
          {results.map((sense) => (
            <li
              key={sense.senseId}
              className="flex items-center justify-between gap-2"
            >
              <span className="text-ink min-w-0">{label(sense)}</span>
              <Button
                variant="ghost"
                size="sm"
                disabled={selected.some(
                  (item) => item.senseId === sense.senseId
                )}
                onClick={() => onAdd(sense)}
              >
                Thêm
              </Button>
            </li>
          ))}
        </ul>
      )}
      <h3 className="text-ink m-0 text-sm font-extrabold">
        Đã chọn · {selected.length}
      </h3>
      <ul className={ADMIN_LIST_CLASS} aria-label="Thẻ đã chọn">
        {selected.length === 0 && (
          <li className="text-text-muted">Chưa chọn thẻ nào.</li>
        )}
        {selected.map((sense) => (
          <li
            key={sense.senseId}
            className="flex items-center justify-between gap-2"
          >
            <span className="text-ink min-w-0">{label(sense)}</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onRemove(sense.senseId)}
            >
              Bỏ
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
