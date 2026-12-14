"use client";
import { Button } from "@/components/ui/button";

import { useCallback, useEffect, useState } from "react";
import { useDeckBatch } from "./use-deck-batch";
import { FlashcardView } from "../flashcards/flashcard-view";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { Pagination } from "@/components/ui/data-display/pagination";
import { useApiResource } from "@/hooks/use-api-resource";
import { fetchPracticeSets, useStartAttempt } from "@/features/practice";
import { VocabularyLoading } from "../shared/vocabulary-status";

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
      <Button variant="link" className="voc-textButton" onClick={back}>
        ← Danh sách bộ từ
      </Button>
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
      <div className="study-heading-row mb-[16px] [&_h2]:m-0 [&_h2]:[font-size:1.25rem] [&_h2]:font-black">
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
              <li
                key={set.id}
                className="glass-card study-card min-w-0 p-[24px] wrap-anywhere [&_h2]:[margin-top:0] [&_h2]:font-black [&_h3]:[margin-top:0] [&_h3]:font-black [&_p]:[line-height:1.6] [&_p]:[color:var(--text-muted)] [@media(max-width:700px)]:p-[20px]"
              >
                <div>
                  <strong>{set.title}</strong>
                  {set.questionCount ? <p>{set.questionCount} câu</p> : null}
                </div>
                <Button
                  type="button"
                  variant="primary"
                  disabled={pending}
                  onClick={() =>
                    void start({
                      source: { type: "PRACTICE_SET", practiceSetId: set.id },
                    })
                  }
                >
                  Làm quiz
                </Button>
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
