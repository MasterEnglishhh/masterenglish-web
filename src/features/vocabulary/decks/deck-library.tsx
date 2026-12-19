"use client";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";

import { useState } from "react";
import { Search } from "lucide-react";
import { useDeckLibrary, type DeckFilter } from "./use-deck-library";
import { DeckSelector } from "./deck-selector";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { Pagination } from "@/components/ui/data-display/pagination";
import { VocabularyLoading } from "../shared/vocabulary-status";
import { styles } from "../shared/vocabulary-styles";

export function DeckLibrary({
  select,
  review,
}: {
  select: (id: string) => void;
  review: () => void;
}) {
  const [page, setPage] = useState(0);
  const [filter, setFilter] = useState({ q: "", level: "" });
  const [draft, setDraft] = useState({ q: "", level: "" });
  const [attempt, setAttempt] = useState(0);
  return (
    <>
      <form
        className={cn(styles.toolbar, styles.deckToolbar)}
        onSubmit={(event) => {
          event.preventDefault();
          setFilter(draft);
          setPage(0);
        }}
      >
        <label className={styles.field}>
          Tìm bộ từ
          <input
            value={draft.q}
            maxLength={100}
            placeholder="Tên chủ đề bạn muốn học..."
            onChange={(e) => setDraft({ ...draft, q: e.target.value })}
          />
        </label>
        <label className={styles.field}>
          Trình độ
          <select
            value={draft.level}
            onChange={(e) => setDraft({ ...draft, level: e.target.value })}
          >
            <option value="">Tất cả trình độ</option>
            {["A1", "A2", "B1", "B2", "C1", "C2"].map((level) => (
              <option key={level}>{level}</option>
            ))}
          </select>
        </label>
        <Button variant="primary" className="voc-primary" type="submit">
          <Search size={16} />
          Tìm kiếm
        </Button>
      </form>
      <DeckLibraryPage
        key={[page, filter.q, filter.level, attempt].join(":")}
        page={page}
        filter={filter}
        select={select}
        review={review}
        retry={() => setAttempt((value) => value + 1)}
        changePage={setPage}
      />
    </>
  );
}

function DeckLibraryPage({
  page,
  filter,
  select,
  review,
  retry,
  changePage,
}: {
  page: number;
  filter: DeckFilter;
  select: (id: string) => void;
  review: () => void;
  retry: () => void;
  changePage: (page: number) => void;
}) {
  const { data, error } = useDeckLibrary(filter, page);
  if (error)
    return (
      <ErrorState message={error} onRetry={retry} idSuffix="-decks-error" />
    );
  if (!data) return <VocabularyLoading />;
  return (
    <>
      {data.warning && (
        <p role="status">Không tải được số thẻ đến hạn: {data.warning}</p>
      )}
      <div className={styles.resultBar}>
        <h2>Bộ từ theo chủ đề</h2>
        <p>{data.decks.totalItems} bộ từ phù hợp</p>
      </div>
      {data.decks.items.length === 0 ? (
        <EmptyState
          title="Chưa có bộ từ phù hợp"
          mascot="thinking"
          idSuffix="-decks-empty"
        >
          Thử một chủ đề khác hoặc thay đổi bộ lọc trình độ.
        </EmptyState>
      ) : (
        <DeckSelector
          decks={data.decks.items}
          totalDue={data.due}
          onSelectDeck={select}
          onOpenReview={review}
        />
      )}
      <Pagination
        page={page + 1}
        totalPages={data.decks.totalPages}
        hasNext={data.decks.hasNext}
        onChange={(next) => changePage(next - 1)}
        label="Phân trang bộ từ"
      />
    </>
  );
}
