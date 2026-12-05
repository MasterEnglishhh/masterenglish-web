"use client";

import { Mascot } from "@/components/mascot";
import { RotateCcw, Shield, Sparkles, Volume2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { BossRushEngine, type BossQuestion, type BossUpgradeInfo } from "../../lib/games/boss-rush-engine";
import { TypingShooterAudio } from "../../lib/typing-shooter-audio";
import type { BossUpgradeId, GameSessionResult, GameWordItem } from "../../types/vocab-games";
import styles from "./vocab-arcade.module.css";

interface BossRushGameProps {
  words: GameWordItem[];
  onComplete: (result: GameSessionResult) => void;
  onExit: () => void;
}

interface BossUiSnapshot {
  floor: number;
  bossName: string;
  bossHp: number;
  bossMaxHp: number;
  playerHp: number;
  playerMaxHp: number;
  score: number;
  combo: number;
  aegisActive: boolean;
  currentQuestion: BossQuestion | null;
  turnTimeLimitMs: number;
  won: boolean;
}

function snapshotBoss(engine: BossRushEngine): BossUiSnapshot {
  return {
    floor: engine.floor,
    bossName: engine.bossName,
    bossHp: engine.bossHp,
    bossMaxHp: engine.bossMaxHp,
    playerHp: engine.playerHp,
    playerMaxHp: engine.playerMaxHp,
    score: engine.score,
    combo: engine.combo,
    aegisActive: engine.aegisActive,
    currentQuestion: engine.currentQuestion,
    turnTimeLimitMs: engine.getTurnTimeLimitMs(),
    won: engine.status === "VICTORY",
  };
}

function BossSvg({ floor }: { floor: number }) {
  const colors = ["#34d399", "#38bdf8", "#a78bfa", "#f59e0b", "#f43f5e"];
  const c = colors[(floor - 1) % colors.length];
  return (
    <svg viewBox="0 0 120 120" className={styles.bossSvg} aria-hidden="true">
      <circle cx="60" cy="62" r={34 + floor * 2} fill={c} opacity="0.22" />
      <path
        d={
          floor === 5
            ? "M60 16 L96 42 L88 94 L32 94 L24 42 Z"
            : floor === 4
              ? "M25 84 Q60 18 95 84 Z"
              : "M28 72 Q28 28 60 28 Q92 28 92 72 Q92 94 60 94 Q28 94 28 72 Z"
        }
        fill={c}
      />
      <circle cx="46" cy="56" r="6" fill="#0f172a" />
      <circle cx="74" cy="56" r="6" fill="#0f172a" />
      <circle cx="48" cy="54" r="2" fill="#fff" />
      <circle cx="76" cy="54" r="2" fill="#fff" />
      <path d="M45 75 Q60 82 75 75" stroke="#0f172a" strokeWidth="4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function BossRushGame({ words, onComplete, onExit }: BossRushGameProps) {
  const engineRef = useRef<BossRushEngine | null>(null);
  const audioRef = useRef<TypingShooterAudio | null>(null);
  const turnStartRef = useRef<number>(0);

  const [started, setStarted] = useState(false);
  const [spellingInput, setSpellingInput] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [upgradeChoices, setUpgradeChoices] = useState<BossUpgradeInfo[]>([]);
  const [turnRemainingMs, setTurnRemainingMs] = useState(8000);
  const [result, setResult] = useState<GameSessionResult | null>(null);
  const [ui, setUi] = useState<BossUiSnapshot | null>(null);

  useEffect(() => {
    const audio = new TypingShooterAudio();
    audioRef.current = audio;
    return () => audio.dispose();
  }, []);

  const startGame = useCallback(() => {
    const engine = new BossRushEngine(words);
    engineRef.current = engine;
    turnStartRef.current = performance.now();
    setTurnRemainingMs(engine.getTurnTimeLimitMs());
    setSpellingInput("");
    setFeedback(null);
    setUpgradeChoices([]);
    setResult(null);
    setStarted(true);
    setUi(snapshotBoss(engine));
    if (engine.currentQuestion?.kind === "LISTENING") {
      audioRef.current?.playPronunciation(engine.currentQuestion.word.audioUrl);
    }
  }, [words]);

  const handleAnswer = useCallback(
    (answer: string) => {
      const engine = engineRef.current;
      if (!engine || engine.status !== "FIGHTING") return;

      const elapsed = performance.now() - turnStartRef.current;
      const res = engine.submitAnswer(answer, elapsed);
      setSpellingInput("");

      if (res.correct) {
        audioRef.current?.playHit(engine.combo);
        setFeedback(res.isCrit ? `CHÍ MẠNG -${res.damageDealt} HP!` : `Đánh trúng -${res.damageDealt} HP!`);
      } else {
        audioRef.current?.playMiss();
        setFeedback(
          res.damageTaken === 0
            ? `Khiên Aegis đã đỡ đòn! Đáp án: ${res.correctAnswer}`
            : `Sai rồi (-${res.damageTaken} HP). Đáp án: ${res.correctAnswer}`,
        );
      }

      if (res.needsUpgradePick) {
        audioRef.current?.playClear();
        setUpgradeChoices(engine.getUpgradeChoices());
      } else if (res.gameEnded) {
        const finalRes = engine.buildResult();
        setResult(finalRes);
        onComplete(finalRes);
      } else {
        turnStartRef.current = performance.now();
        setTurnRemainingMs(engine.getTurnTimeLimitMs());
        if (engine.currentQuestion?.kind === "LISTENING") {
          audioRef.current?.playPronunciation(engine.currentQuestion.word.audioUrl);
        }
      }
      setUi(snapshotBoss(engine));
    },
    [onComplete],
  );

  const handlePickUpgrade = useCallback((id: BossUpgradeId) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.pickUpgrade(id);
    setUpgradeChoices([]);
    setFeedback(null);
    turnStartRef.current = performance.now();
    setTurnRemainingMs(engine.getTurnTimeLimitMs());
    setUi(snapshotBoss(engine));
  }, []);

  useEffect(() => {
    if (!started || result || upgradeChoices.length > 0) return;
    const id = window.setInterval(() => {
      const engine = engineRef.current;
      if (!engine || engine.status !== "FIGHTING") return;
      const limit = engine.getTurnTimeLimitMs();
      const left = Math.max(0, limit - (performance.now() - turnStartRef.current));
      setTurnRemainingMs(left);
      if (left === 0) {
        handleAnswer("");
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [started, result, upgradeChoices.length, handleAnswer]);

  if (!started) {
    return (
      <div className={styles.panelCard}>
        <h2 style={{ margin: 0 }}>Vocab Boss Rush — Mascot Leo Tháp 5 Tầng</h2>
        <p className={styles.mutedText}>
          Đồng hành cùng linh vật MasterEnglish vượt qua 5 Boss (Chính tả, Thính giác, Ngữ cảnh).
          Trả lời nhanh dưới 2.8s để tung đòn <strong>Chí mạng</strong> và chọn nâng cấp Roguelite sau mỗi tầng!
        </p>
        <div className={styles.actionsRow}>
          <button type="button" className="button button-dark" onClick={startGame}>
            Vào tháp chiến đấu
          </button>
          <button type="button" className="button button-light" onClick={onExit}>
            Quay lại Hub
          </button>
        </div>
      </div>
    );
  }

  if (result) {
    return (
      <div className={styles.panelCard}>
        <h2 style={{ margin: 0 }}>{ui?.won ? "Chiến thắng Trùm Cuối Tháp!" : "Linh vật đã kiệt sức"}</h2>
        <div className={styles.statsRow}>
          <div className={styles.statBox}>
            <strong>{result.score.toLocaleString()}</strong>
            <span>Điểm số</span>
          </div>
          <div className={styles.statBox}>
            <strong>Tầng {result.stageReached}/5</strong>
            <span>Tiến độ</span>
          </div>
          <div className={styles.statBox}>
            <strong>{result.accuracyPct}%</strong>
            <span>Chính xác</span>
          </div>
          <div className={styles.statBox}>
            <strong>{result.maxCombo}x</strong>
            <span>Combo cao nhất</span>
          </div>
        </div>
        <div className={styles.actionsRow}>
          <button type="button" className="button button-dark" onClick={startGame}>
            <RotateCcw size={16} /> Chơi lại từ Tầng 1
          </button>
          <button type="button" className="button button-light" onClick={onExit}>
            Đổi game khác
          </button>
        </div>
      </div>
    );
  }

  if (!ui) return null;
  const q = ui.currentQuestion;
  const timePct = Math.round((turnRemainingMs / ui.turnTimeLimitMs) * 100);

  return (
    <div className={styles.panelCard}>
      <div className={styles.hudInline}>
        <div className={styles.hudGroup}>
          <span className={styles.hudChip}>Tầng {ui.floor}/5</span>
          <span>{ui.score.toLocaleString()} điểm</span>
          {ui.aegisActive && (
            <span className={styles.comboPill}>
              <Shield size={14} /> Khiên Aegis
            </span>
          )}
        </div>
        <button type="button" className="button button-light" style={{ minHeight: 34, padding: "0 12px" }} onClick={onExit}>
          Thoát
        </button>
      </div>

      <div className={styles.bossArena}>
        <div className={styles.fighterCol}>
          <Mascot
            expression={ui.playerHp <= 30 ? "thinking" : ui.combo >= 3 ? "celebrating" : "happy"}
            idSuffix="-boss-arena"
            className={styles.bossMascot}
          />
          <div className={styles.hpLabel}>Linh vật ({ui.playerHp}/{ui.playerMaxHp})</div>
          <div className={styles.hpBar}>
            <div className={styles.hpFillPlayer} style={{ width: `${(ui.playerHp / ui.playerMaxHp) * 100}%` }} />
          </div>
        </div>

        <div className={styles.vsBadge}>VS</div>

        <div className={styles.fighterCol}>
          <BossSvg floor={ui.floor} />
          <div className={styles.hpLabel}>{ui.bossName} ({ui.bossHp}/{ui.bossMaxHp})</div>
          <div className={styles.hpBar}>
            <div className={styles.hpFillBoss} style={{ width: `${(ui.bossHp / ui.bossMaxHp) * 100}%` }} />
          </div>
        </div>
      </div>

      <div className={styles.turnTimerBar}>
        <div className={styles.turnTimerFill} style={{ width: `${timePct}%` }} />
      </div>

      {feedback && <div className={styles.feedbackToast}>{feedback}</div>}

      {upgradeChoices.length > 0 ? (
        <div>
          <div className={styles.sectionLabel}>
            <Sparkles size={14} /> Hạ Boss thành công! Chọn 1 nâng cấp cho Tầng {ui.floor + 1}
          </div>
          <div className={styles.upgradeGrid}>
            {upgradeChoices.map((u) => (
              <button
                key={u.id}
                type="button"
                className={styles.upgradeCard}
                onClick={() => handlePickUpgrade(u.id)}
              >
                <strong>{u.title}</strong>
                <span>{u.desc}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        q && (
          <div className={styles.questionBox}>
            <div className={styles.questionPrompt}>
              <span>{q.prompt}</span>
              {q.word.audioUrl && (
                <button
                  type="button"
                  className="button button-light"
                  style={{ minHeight: 34, padding: "0 12px" }}
                  onClick={() => audioRef.current?.playPronunciation(q.word.audioUrl)}
                >
                  <Volume2 size={15} /> Nghe
                </button>
              )}
            </div>

            {q.kind === "SPELLING" ? (
              <form
                className={styles.spellingForm}
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAnswer(spellingInput);
                }}
              >
                <input
                  type="text"
                  value={spellingInput}
                  onChange={(e) => setSpellingInput(e.target.value)}
                  placeholder={`Gõ từ tiếng Anh (${q.word.normalizedWord.length} chữ cái)...`}
                  autoFocus
                  className={styles.spellingInput}
                />
                <button type="submit" className="button button-dark">
                  Tung đòn (+40% DMG)
                </button>
              </form>
            ) : (
              <div className={styles.optionsGrid}>
                {q.options.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    className={styles.answerBtn}
                    onClick={() => handleAnswer(opt)}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            )}
          </div>
        )
      )}
    </div>
  );
}
