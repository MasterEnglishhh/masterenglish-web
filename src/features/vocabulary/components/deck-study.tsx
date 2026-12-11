"use client";

import { useCallback, useEffect, useState } from "react";
import { useDeckBatch } from "../hooks/use-deck-batch";
import { FlashcardView } from "./flashcard-view";
import { ErrorState } from "@/components/shared/error-state";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { useApiResource } from "@/hooks/use-api-resource";
import { fetchPracticeSets, useStartAttempt } from "@/features/practice";
import { VocabularyLoading } from "./vocabulary-status";
import styles from "./vocabulary.module.css";

export function DeckStudy({
  deckId,
  back,
}: {
  deckId: string;
  back: () => void;
}) {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);
  const [page, setPage] = useState(0);
  const [attempt, setAttempt] = useState(0);
  return (
    <>
      <button className={styles.textButton} onClick={back}>
        ← Danh sách bộ từ
      </button>
      <DeckQuizzes deckId={deckId} />
      <DeckBatch
        key={[deckId, page, attempt].join(":")}
        deckId={deckId}
        page={page}
        back={back}
        reload={() => setAttempt((value) => value + 1)}
        changePage={setPage}
      />
    </>
  );
}
function DeckQuizzes({ deckId }: { deckId: string }) {
  const load = useCallback(
    (signal: AbortSignal) =>
      fetchPracticeSets({ category: "VOCABULARY", deckId }, signal),
    [deckId]
  );
  const { data, error, isLoading, reload } = useApiResource(load);
  const { start, pending, failure } = useStartAttempt();
  return (
    <section className="study-section" aria-labelledby="deck-quiz-title">
      <div className="study-heading-row">
        <h2 id="deck-quiz-title">Quiz của bộ thẻ</h2>
      </div>
      {isLoading && <p role="status">Đang tải quiz...</p>}
      {error && (
        <ErrorState message={error} onRetry={reload} idSuffix="-quiz-error" />
      )}
      {data &&
        !isLoading &&
        !error &&
        (data.items.length === 0 ? (
          <EmptyState title="Bộ thẻ này chưa có quiz">
            Quiz sẽ xuất hiện khi bộ thẻ có bộ đề từ vựng.
          </EmptyState>
        ) : (
          <ul className="study-list">
            {data.items.map((set) => (
              <li key={set.id} className="glass-card study-card">
                <div>
                  <strong>{set.title}</strong>
                  {set.questionCount ? <p>{set.questionCount} câu</p> : null}
                </div>
                <button
                  type="button"
                  className="btn-primary"
                  disabled={pending}
                  onClick={() =>
                    void start({
                      source: { type: "PRACTICE_SET", practiceSetId: set.id },
                    })
                  }
                >
                  Làm quiz
                </button>
              </li>
            ))}
          </ul>
        ))}
      {failure && <p role="alert">{failure}</p>}
    </section>
  );
}
function DeckBatch({
  deckId,
  page,
  back,
  reload,
  changePage,
}: {
  deckId: string;
  page: number;
  back: () => void;
  reload: () => void;
  changePage: (page: number) => void;
}) {
  const { data, error } = useDeckBatch(deckId, page);
  if (error)
    return (
      <ErrorState message={error} onRetry={reload} idSuffix="-study-error" />
    );
  if (!data) return <VocabularyLoading />;
  return (
    <>
      <FlashcardView
        cards={data.cards.items}
        title={data.title}
        onBackToDecks={back}
        onReloadQueue={reload}
      />
      <Pagination
        page={page + 1}
        totalPages={data.cards.totalPages}
        hasNext={data.cards.hasNext}
        onChange={(next) => changePage(next - 1)}
        label="Phân trang thẻ"
      />
    </>
  );
}
