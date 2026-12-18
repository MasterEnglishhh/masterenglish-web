"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef } from "react";
import {
  BookOpen,
  Bookmark,
  Crosshair,
  LibraryBig,
  Mic,
  Search,
} from "lucide-react";
import { RouteTransition } from "@/components/shared/route-transition";
import { useSlidingIndicator } from "@/hooks/use-sliding-indicator";
import { styles } from "./shared/vocabulary-styles";
import { useAuthSession } from "@/features/auth";
import { DeckLibrary } from "./decks/deck-library";
import { DeckStudy } from "./decks/deck-study";
import { WordCatalog } from "./catalog/word-catalog";
import { VoiceSubmissionsView } from "./voice/voice-submissions-view";
import { isUuid } from "@/lib/http/api-validation";
import { ErrorState } from "@/components/shared/feedback/error-state";

const VIEWS = ["decks", "words", "saved", "voices"] as const;

export function VocabularyView() {
  const router = useRouter();
  const tabsRef = useRef<HTMLElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const params = useSearchParams();
  const { user } = useAuthSession();
  const deckId = params.get("deck");
  const back = () => router.push("/learn/vocabulary");
  const requestedView = params.get("view");
  const view: (typeof VIEWS)[number] =
    requestedView === "words" ||
    requestedView === "saved" ||
    requestedView === "voices"
      ? requestedView
      : "decks";
  useSlidingIndicator(tabsRef, indicatorRef, deckId ? "" : view);
  if (deckId && !isUuid(deckId))
    return (
      <>
        <h1>Bộ từ vựng</h1>
        <ErrorState
          message="Mã bộ từ trong đường dẫn không hợp lệ."
          onRetry={back}
          retryLabel="Về danh sách bộ từ"
        />
      </>
    );
  if (deckId)
    return (
      <DeckStudy key={user?.id + ":" + deckId} deckId={deckId} back={back} />
    );
  return (
    <>
      <header className={styles.header}>
        <div>
          <span className="section-kicker">KHÔNG GIAN TỪ VỰNG</span>
          <h1>
            Từ mới, <em>thêm tự tin.</em>
          </h1>
          <p>
            Chọn bộ từ, nghe phát âm và lưu lại những nghĩa bạn muốn ghi nhớ.
          </p>
        </div>
        <span className={styles.headerIcon}>
          <BookOpen size={30} aria-hidden="true" />
        </span>
      </header>
      <nav ref={tabsRef} aria-label="Danh mục từ vựng" className={styles.tabs}>
        <span
          ref={indicatorRef}
          className={`slide-indicator ${styles.tabIndicator}`}
          data-slot="slide-indicator"
          aria-hidden="true"
        />
        {[
          ["decks", "Bộ từ"],
          ["words", "Tra từ"],
          ["saved", "Từ đã lưu"],
          ["voices", "Bài thu của tôi"],
        ].map(([key, label]) => (
          <button
            key={key}
            className={styles.tab}
            aria-current={view === key ? "page" : undefined}
            onClick={() => router.push("/learn/vocabulary?view=" + key)}
          >
            {key === "decks" ? (
              <LibraryBig size={17} />
            ) : key === "words" ? (
              <Search size={17} />
            ) : key === "saved" ? (
              <Bookmark size={17} />
            ) : (
              <Mic size={17} />
            )}
            {label}
          </button>
        ))}
        <Link href="/learn/vocabulary/shooter" className={styles.tab}>
          <Crosshair size={17} />
          Word Strike
        </Link>
      </nav>
      <RouteTransition transitionKey={view} order={VIEWS.indexOf(view)}>
        {view === "words" || view === "saved" ? (
          <WordCatalog key={user?.id + ":" + params.toString()} mode={view} />
        ) : view === "voices" ? (
          <VoiceSubmissionsView key={user?.id} />
        ) : (
          <DeckLibrary
            key={user?.id}
            select={(id) =>
              router.push("/learn/vocabulary?deck=" + encodeURIComponent(id))
            }
            review={() => router.push("/learn/review")}
          />
        )}
      </RouteTransition>
    </>
  );
}
