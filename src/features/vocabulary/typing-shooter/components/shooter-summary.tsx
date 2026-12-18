"use client";

import { Trophy } from "lucide-react";
import { useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import type { ShooterSaveState } from "../hooks/use-typing-shooter";
import type { TypingSessionSummaryDto } from "../api/typing-shooter.api";
import type {
  ShooterSessionSummary,
  ShooterWordItem,
} from "../model/typing-shooter";
import styles from "./typing-shooter.module.css";

interface ShooterSummaryProps {
  summary: ShooterSessionSummary;
  previousRecord: TypingSessionSummaryDto | null;
  saveState?: ShooterSaveState;
  saveError?: string | null;
  canRetrySave?: boolean;
  onRetrySave?: () => void;
  onReplay: () => void;
  onPracticeMissed: (words: ShooterWordItem[]) => void;
  onBackToLobby: () => void;
  onPlayPronunciation: (url: string | null) => void;
}

export function ShooterSummary({
  summary,
  previousRecord,
  saveState = "IDLE",
  saveError = null,
  canRetrySave = false,
  onRetrySave,
  onReplay,
  onPracticeMissed,
  onBackToLobby,
  onPlayPronunciation,
}: ShooterSummaryProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Enter" && document.activeElement?.tagName !== "BUTTON") {
        e.preventDefault();
        onReplay();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onReplay]);

  const isNewScoreRecord =
    Boolean(previousRecord && previousRecord.totalSessions > 0) &&
    summary.score > (previousRecord?.bestScore ?? 0);
  const isNewWpmRecord =
    Boolean(previousRecord && previousRecord.totalSessions > 0) &&
    summary.wpm > (previousRecord?.bestWpm ?? 0);

  const troubleWords = useMemo(() => {
    const missedIds = new Set(summary.missedWords.map((w) => w.wordSenseId));
    const map = new Map<string, { word: ShooterWordItem; mistakes: number }>();
    for (const o of summary.outcomes) {
      if (
        o.outcome === "CLEARED" &&
        o.mistakes > 0 &&
        !missedIds.has(o.word.wordSenseId)
      ) {
        const prev = map.get(o.word.wordSenseId);
        if (prev) prev.mistakes += o.mistakes;
        else
          map.set(o.word.wordSenseId, { word: o.word, mistakes: o.mistakes });
      }
    }
    return [...map.values()]
      .sort((a, b) => b.mistakes - a.mistakes)
      .slice(0, 6);
  }, [summary.missedWords, summary.outcomes]);

  const maxWaveWpm = useMemo(
    () => Math.max(1, ...summary.waveHistory.map((w) => w.wpm)),
    [summary.waveHistory]
  );

  return (
    <div className={styles.summaryCard}>
      <div className={styles.summaryHeaderRow}>
        <div>
          <div className={styles.sectionLabel}>Tổng kết ván đấu</div>
          <h2 style={{ margin: 0, fontSize: "1.4rem", color: "var(--ink)" }}>
            Đạt Wave {summary.waveReached} • {summary.score.toLocaleString()}{" "}
            điểm
          </h2>
        </div>
        {(isNewScoreRecord || isNewWpmRecord) && (
          <span className={styles.newRecordBadge}>
            <Trophy size={15} />
            {isNewScoreRecord ? "Kỷ lục điểm mới!" : "Kỷ lục WPM mới!"}
          </span>
        )}
      </div>

      {saveState === "SAVING" && (
        <div className={styles.saveStatusInfo} aria-live="polite">
          Đang lưu kết quả ván đấu...
        </div>
      )}

      {saveState === "ERROR" && saveError && (
        <div className={styles.saveStatusError} role="alert">
          <span>{saveError}</span>
          {canRetrySave && onRetrySave && (
            <Button variant="secondary" size="sm" onClick={onRetrySave}>
              Thử lưu lại
            </Button>
          )}
        </div>
      )}

      <div className={styles.statsGrid}>
        <div className={styles.statBox}>
          <div className={styles.statValue}>{summary.wpm}</div>
          <div className={styles.statLabel}>WPM trung bình</div>
        </div>
        <div className={styles.statBox}>
          <div className={styles.statValue}>{summary.accuracy}%</div>
          <div className={styles.statLabel}>Độ chính xác</div>
        </div>
        <div className={styles.statBox}>
          <div className={styles.statValue}>{summary.maxCombo}x</div>
          <div className={styles.statLabel}>Combo cao nhất</div>
        </div>
        <div className={styles.statBox}>
          <div className={styles.statValue}>{summary.clearedCount}</div>
          <div className={styles.statLabel}>Từ đã bắn hạ</div>
        </div>
        <div className={styles.statBox}>
          <div className={styles.statValue}>{summary.missedWords.length}</div>
          <div className={styles.statLabel}>Từ vừa trượt</div>
        </div>
      </div>

      {summary.waveHistory.length > 0 && (
        <div>
          <div className={styles.sectionLabel}>Nhịp độ qua từng Wave</div>
          <div className={styles.waveChart}>
            {summary.waveHistory.map((point) => (
              <div key={point.wave} className={styles.waveCol}>
                <span className={styles.waveWpmLabel}>{point.wpm}</span>
                <div className={styles.waveBarTrack}>
                  <div
                    className={styles.waveBarFill}
                    style={{
                      height: `${Math.max(12, Math.round((point.wpm / maxWaveWpm) * 100))}%`,
                    }}
                  />
                </div>
                <span className={styles.waveLabel}>W{point.wave}</span>
                <span className={styles.waveAccLabel}>{point.accuracy}%</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {summary.missedWords.length > 0 && (
        <div>
          <div className={styles.sectionLabel}>Từ vừa trượt cần ôn lại</div>
          <div className={styles.missedList}>
            {summary.missedWords.map((w) => (
              <div key={w.wordSenseId} className={styles.missedRow}>
                <div>
                  <strong>{w.headword}</strong>{" "}
                  {w.partOfSpeech && (
                    <span className={styles.posTag}>{w.partOfSpeech}</span>
                  )}{" "}
                  {w.ipa && (
                    <span style={{ color: "var(--ink-muted, #55597a)" }}>
                      {w.ipa}
                    </span>
                  )}
                  <div
                    style={{
                      fontSize: "0.85rem",
                      color: "var(--ink-muted, #55597a)",
                    }}
                  >
                    {w.meaningVi}
                  </div>
                </div>
                {w.audioUrl && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onPlayPronunciation(w.audioUrl)}
                  >
                    Nghe lại
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {troubleWords.length > 0 && (
        <div>
          <div className={styles.sectionLabel}>Từ gõ đúng nhưng còn vấp</div>
          <div className={styles.missedList}>
            {troubleWords.map(({ word, mistakes }) => (
              <div key={word.wordSenseId} className={styles.missedRow}>
                <div>
                  <strong>{word.headword}</strong>{" "}
                  <span className={styles.mistakePill}>{mistakes} lỗi gõ</span>
                  <div
                    style={{
                      fontSize: "0.85rem",
                      color: "var(--ink-muted, #55597a)",
                    }}
                  >
                    {word.meaningVi}
                  </div>
                </div>
                {word.audioUrl && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onPlayPronunciation(word.audioUrl)}
                  >
                    Nghe lại
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className={styles.actionsRow}>
        <Button variant="primary" size="lg" onClick={onReplay}>
          Chơi lại ngay
        </Button>
        {summary.missedWords.length >= 2 && (
          <Button
            variant="lime"
            size="lg"
            onClick={() => onPracticeMissed(summary.missedWords)}
          >
            Bắn lại riêng {summary.missedWords.length} từ vừa trượt
          </Button>
        )}
        <Button variant="secondary" size="lg" onClick={onBackToLobby}>
          Đổi bộ thẻ / chế độ
        </Button>
      </div>
    </div>
  );
}
