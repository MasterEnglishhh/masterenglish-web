"use client";
import { Button, buttonVariants } from "@/components/ui/button";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuthSession } from "@/features/auth";
import type { DueQueueResponse } from "./shared/vocabulary.model";
import { fetchDueQueue } from "./shared/vocabulary.api";
import { FlashcardView } from "./flashcards/flashcard-view";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { ErrorState } from "@/components/shared/feedback/error-state";
import Link from "next/link";
import { isUuid } from "@/lib/http/api-validation";

export function ReviewView() {
  const params = useSearchParams();
  const { user } = useAuthSession();
  const deckId = params.get("deck") || undefined;
  const [attempt, setAttempt] = useState(0);
  if (deckId && !isUuid(deckId))
    return <ErrorState message="Mã bộ từ cần ôn không hợp lệ." />;
  return (
    <ReviewQueue
      key={[user?.id, deckId, attempt].join(":")}
      deckId={deckId}
      reload={() => setAttempt((value) => value + 1)}
    />
  );
}
function ReviewQueue({
  deckId,
  reload,
}: {
  deckId?: string;
  reload: () => void;
}) {
  const router = useRouter();
  const [data, setData] = useState<DueQueueResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    void fetchDueQueue({ deckId, limit: 20 }).then((result) => {
      if (!active) return;
      if (result.ok) setData(result.data);
      else setError(result.error.message);
    });
    return () => {
      active = false;
    };
  }, [deckId]);
  if (error)
    return (
      <ErrorState message={error} onRetry={reload} idSuffix="-review-error" />
    );
  if (!data) return <p role="status">Đang tải các thẻ đến hạn...</p>;
  if (data.cards.length === 0)
    return (
      <EmptyState
        title="Không có thẻ đến hạn"
        mascot="sleepy"
        idSuffix="-review"
        action={
          <Link className={buttonVariants()} href="/learn/vocabulary">
            Học từ mới
          </Link>
        }
      >
        Bạn có thể học từ mới hoặc quay lại khi đến lịch ôn tiếp theo.
      </EmptyState>
    );
  return (
    <>
      <p>
        {data.totalDue} thẻ đến hạn. Đang hiển thị {data.cards.length} thẻ trong
        lượt này.
      </p>
      <FlashcardView
        cards={data.cards}
        title="ÔN TẬP ĐẾN HẠN"
        onReloadQueue={reload}
        onBackToDecks={() => router.push("/learn/vocabulary")}
      />
      <Button variant="outline" onClick={reload}>
        Tải lại hàng đợi đến hạn
      </Button>
    </>
  );
}
