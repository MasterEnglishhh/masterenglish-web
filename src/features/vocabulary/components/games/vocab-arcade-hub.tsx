"use client";

import { Crosshair, Flame, Layers } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDeckLibrary } from "../../hooks/use-deck-library";
import {
  completeVocabGameSession,
  fetchVocabGameSummary,
  startVocabGameSession,
  type VocabGameSummaryDto,
} from "../../lib/games/vocab-games-client";
import { normalizeGameWords } from "../../lib/games/shared-word-pool";
import { fetchDeckCards } from "../../lib/vocabulary-client";
import type { GameSessionResult, GameWordItem, VocabGameType } from "../../types/vocab-games";
import type { WordSenseCardDto } from "../../types/vocabulary";
import { BossRushGame } from "./boss-rush-game";
import { MatchMadnessGame } from "./match-madness-game";
import styles from "./vocab-arcade.module.css";

const EMPTY_FILTER = { q: "", level: "" };

export function VocabArcadeHub() {
  const params = useSearchParams();
  const initialParam = params.get("game");

  const { data: libraryData, error: libraryError } = useDeckLibrary(EMPTY_FILTER, 0);
  const decks = useMemo(() => libraryData?.decks?.items ?? [], [libraryData]);

  const [selectedDeckId, setSelectedDeckId] = useState("");
  const activeDeckId = selectedDeckId || decks[0]?.id || "";

  const [rawCards, setRawCards] = useState<WordSenseCardDto[]>([]);
  const [loadedDeckId, setLoadedDeckId] = useState<string | null>(null);
  const [activeGame, setActiveGame] = useState<"match" | "boss" | null>(
    initialParam === "match" ? "match" : initialParam === "boss" ? "boss" : null,
  );
  const [summaries, setSummaries] = useState<Partial<Record<VocabGameType, VocabGameSummaryDto>>>({});
  const sessionIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!activeDeckId) return;
    let active = true;
    void fetchDeckCards(activeDeckId, { page: 0, size: 50 }).then((res) => {
      if (!active) return;
      if (res.success) setRawCards(res.data.items);
      setLoadedDeckId(activeDeckId);
    });
    return () => {
      active = false;
    };
  }, [activeDeckId]);

  const refreshSummaries = useCallback(() => {
    const types: VocabGameType[] = ["WORD_STRIKE", "MATCH_MADNESS", "VOCAB_BOSS_RUSH"];
    for (const gt of types) {
      void fetchVocabGameSummary(gt).then((res) => {
        if (res.ok) setSummaries((prev) => ({ ...prev, [gt]: res.data }));
      });
    }
  }, []);

  useEffect(() => {
    refreshSummaries();
  }, [refreshSummaries]);

  const words: GameWordItem[] = useMemo(() => {
    if (!activeDeckId || loadedDeckId !== activeDeckId) return [];
    return normalizeGameWords(rawCards);
  }, [activeDeckId, loadedDeckId, rawCards]);

  const handleLaunchGame = (game: "match" | "boss") => {
    if (!activeDeckId || words.length < 5) return;
    const gameType: VocabGameType = game === "match" ? "MATCH_MADNESS" : "VOCAB_BOSS_RUSH";
    sessionIdRef.current = null;
    void startVocabGameSession({ deckId: activeDeckId, gameType, mode: "STANDARD" }).then((res) => {
      if (res.ok) sessionIdRef.current = res.data.sessionId;
    });
    setActiveGame(game);
  };

  const handleCompleteGame = useCallback(
    (result: GameSessionResult) => {
      const sid = sessionIdRef.current;
      if (!sid) return;
      sessionIdRef.current = null;
      void completeVocabGameSession(sid, result).then((res) => {
        if (res.ok) refreshSummaries();
      });
    },
    [refreshSummaries],
  );

  return (
    <main className={styles.wrapper}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Vocab Arcade — Kho Trò Chơi Từ Vựng</h1>
          <p className={styles.mutedText}>
            3 chế độ game luyện phản xạ gõ, nối cặp siêu tốc và đánh Boss theo ngữ cảnh.
          </p>
        </div>
        <Link href="/learn/vocabulary" className="button button-light" style={{ minHeight: 40, padding: "0 16px" }}>
          ← Quay lại Từ vựng
        </Link>
      </header>

      {activeGame === "match" && (
        <MatchMadnessGame words={words} onComplete={handleCompleteGame} onExit={() => setActiveGame(null)} />
      )}

      {activeGame === "boss" && (
        <BossRushGame words={words} onComplete={handleCompleteGame} onExit={() => setActiveGame(null)} />
      )}

      {!activeGame && (
        <>
          <div className={styles.panelCard}>
            <div className={styles.sectionLabel}>Chọn bộ thẻ từ vựng chung</div>
            <select
              className={styles.select}
              value={activeDeckId}
              onChange={(e) => setSelectedDeckId(e.target.value)}
              aria-label="Chọn bộ thẻ từ vựng"
            >
              {decks.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title} ({d.cardCount} từ)
                </option>
              ))}
            </select>
            {libraryError && <p className="account-status-error">{libraryError}</p>}
          </div>

          <div className={styles.arcadeGrid}>
            <div className={styles.gameCard}>
              <div>
                <span className={styles.gameBadge}>
                  <Crosshair size={14} /> Phản xạ & Chính tả
                </span>
                <h2 style={{ margin: "10px 0 6px", fontSize: "1.18rem" }}>Word Strike</h2>
                <p className={styles.mutedText}>
                  Bắn hạ từ rơi trên Canvas 60FPS với 3 giao diện (Hộ vệ Linh vật, Chiến hạm, Bầu trời).
                </p>
              </div>
              <Link href="/learn/vocabulary/shooter" className="button button-dark">
                Mở Word Strike
              </Link>
            </div>

            <div className={styles.gameCard}>
              <div>
                <span className={styles.gameBadge}>
                  <Layers size={14} /> Siêu tốc 90 giây
                </span>
                <h2 style={{ margin: "10px 0 6px", fontSize: "1.18rem" }}>Match Madness</h2>
                <p className={styles.mutedText}>
                  Nối nhanh 5 cặp từ – nghĩa (hoặc Audio Match), tích Fever +5 giây.
                  {summaries.MATCH_MADNESS && summaries.MATCH_MADNESS.totalSessions > 0
                    ? ` Kỷ lục: ${summaries.MATCH_MADNESS.bestScore.toLocaleString()}đ.`
                    : ""}
                </p>
              </div>
              <button
                type="button"
                className="button button-dark"
                disabled={words.length < 5}
                onClick={() => handleLaunchGame("match")}
              >
                Chơi Match Madness ({words.length} từ)
              </button>
            </div>

            <div className={styles.gameCard}>
              <div>
                <span className={styles.gameBadge}>
                  <Flame size={14} /> Roguelite 5 Tầng
                </span>
                <h2 style={{ margin: "10px 0 6px", fontSize: "1.18rem" }}>Vocab Boss Rush</h2>
                <p className={styles.mutedText}>
                  Cùng Mascot đánh 5 Boss với 3 dạng đòn đánh & 6 thẻ nâng cấp.
                  {summaries.VOCAB_BOSS_RUSH && summaries.VOCAB_BOSS_RUSH.totalSessions > 0
                    ? ` Tầng cao nhất: ${summaries.VOCAB_BOSS_RUSH.bestStage}/5.`
                    : ""}
                </p>
              </div>
              <button
                type="button"
                className="button button-dark"
                disabled={words.length < 5}
                onClick={() => handleLaunchGame("boss")}
              >
                Chơi Boss Rush ({words.length} từ)
              </button>
            </div>
          </div>
        </>
      )}
    </main>
  );
}
