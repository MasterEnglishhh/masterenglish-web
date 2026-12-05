import { buildClozeSentence, pickDistractors, shuffleArray } from "./shared-word-pool.ts";
import type {
  BossUpgradeId,
  GameItemOutcome,
  GameSessionResult,
  GameWordItem,
} from "../../types/vocab-games.ts";

export type BossQuestionKind = "MEANING_CHOICE" | "LISTENING" | "CLOZE" | "SPELLING";

export interface BossQuestion {
  word: GameWordItem;
  kind: BossQuestionKind;
  prompt: string;
  options: string[];
  correctAnswer: string;
}

export interface BossUpgradeInfo {
  id: BossUpgradeId;
  title: string;
  desc: string;
}

export const BOSS_UPGRADES: BossUpgradeInfo[] = [
  { id: "AEGIS", title: "Khiên Aegis", desc: "Chặn hoàn toàn sát thương của lần trả lời sai tiếp theo." },
  { id: "CRIT_LENS", title: "Nhãn Quan Chí Mạng", desc: "Ngưỡng đánh Crit tăng lên 4.0s và sát thương Crit x2.2." },
  { id: "HOURGLASS", title: "Đồng Hồ Cát", desc: "Cộng thêm +2.5s thời gian suy nghĩ cho mọi lượt." },
  { id: "VAMPIRIC", title: "Hấp Thụ Tri Thức", desc: "Hồi 20% HP mỗi khi đạt chuỗi 4 đòn đúng liên tiếp." },
  { id: "FIFTY_FIFTY", title: "Loại Nhiễu 50/50", desc: "Loại bỏ 1 đáp án sai ở 2 lượt đầu mỗi trận Boss." },
  { id: "VENGEANCE", title: "Phản Kích Phục Thù", desc: "Gặp lại từ từng trả lời sai gây sát thương x2.5." },
];

const BOSS_NAMES = [
  "Slime Chính tả",
  "Golem Âm thanh",
  "Bóng ma Ngữ cảnh",
  "Rồng Từ vựng",
  "Trùm Cuối Tháp",
];

const BOSS_MAX_HP = [100, 120, 140, 160, 200];

export interface TurnResolution {
  correct: boolean;
  isCrit: boolean;
  damageDealt: number;
  damageTaken: number;
  bossDefeated: boolean;
  gameEnded: boolean;
  needsUpgradePick: boolean;
  correctAnswer: string;
}

export class BossRushEngine {
  private pool: GameWordItem[];
  private cursor = 0;

  public floor = 1;
  public bossName = BOSS_NAMES[0];
  public bossHp = BOSS_MAX_HP[0];
  public bossMaxHp = BOSS_MAX_HP[0];
  public playerHp = 100;
  public playerMaxHp = 100;
  public score = 0;
  public combo = 0;
  public maxCombo = 0;
  public totalTurns = 0;
  public correctTurns = 0;
  public elapsedMs = 0;
  public turnIndexInFloor = 0;
  public aegisActive = false;
  public upgrades: Set<BossUpgradeId> = new Set();
  public missedIds: Set<string> = new Set();
  public missedMap = new Map<string, GameWordItem>();
  public outcomes: GameItemOutcome[] = [];
  public currentQuestion: BossQuestion | null = null;
  public status: "FIGHTING" | "PICK_UPGRADE" | "VICTORY" | "DEFEAT" = "FIGHTING";

  constructor(words: GameWordItem[]) {
    this.pool = shuffleArray(words);
    this.nextQuestion();
  }

  public getTurnTimeLimitMs(): number {
    return this.upgrades.has("HOURGLASS") ? 10_500 : 8_000;
  }

  public getCritThresholdMs(): number {
    return this.upgrades.has("CRIT_LENS") ? 4_000 : 2_800;
  }

  public nextQuestion(): void {
    if (this.pool.length === 0) return;
    const word = this.pool[this.cursor % this.pool.length];
    this.cursor = (this.cursor + 1) % this.pool.length;

    const isFinalShieldTurn = this.floor === 5 && this.turnIndexInFloor % 3 === 2;
    let kind: BossQuestionKind = "MEANING_CHOICE";

    if (isFinalShieldTurn) {
      kind = "SPELLING";
    } else {
      const roll = this.turnIndexInFloor % 3;
      if (roll === 1) {
        const cloze = buildClozeSentence(word);
        kind = cloze ? "CLOZE" : "SPELLING";
      } else if (roll === 2 && word.audioUrl) {
        kind = "LISTENING";
      }
    }

    if (kind === "SPELLING") {
      this.currentQuestion = {
        word,
        kind,
        prompt: word.meaningVi,
        options: [],
        correctAnswer: word.normalizedWord,
      };
      return;
    }

    if (kind === "CLOZE") {
      const cloze = buildClozeSentence(word) ?? `Điền từ có nghĩa "${word.meaningVi}"`;
      const distractors = pickDistractors(word, this.pool, 3).map((d) => d.headword);
      const options = shuffleArray([word.headword, ...distractors]);
      this.currentQuestion = {
        word,
        kind,
        prompt: cloze,
        options: this.applyFiftyFifty(options, word.headword),
        correctAnswer: word.headword,
      };
      return;
    }

    // MEANING_CHOICE or LISTENING
    const distractors = pickDistractors(word, this.pool, 3).map((d) => d.meaningVi);
    const options = shuffleArray([word.meaningVi, ...distractors]);
    this.currentQuestion = {
      word,
      kind,
      prompt: kind === "LISTENING" ? "Nghe phát âm và chọn nghĩa đúng" : word.headword,
      options: this.applyFiftyFifty(options, word.meaningVi),
      correctAnswer: word.meaningVi,
    };
  }

  private applyFiftyFifty(options: string[], correct: string): string[] {
    if (!this.upgrades.has("FIFTY_FIFTY") || this.turnIndexInFloor >= 2 || options.length <= 2) {
      return options;
    }
    const wrong = options.find((o) => o !== correct);
    return wrong ? options.filter((o) => o !== wrong) : options;
  }

  public submitAnswer(answer: string, responseMs: number): TurnResolution {
    const q = this.currentQuestion;
    if (!q || this.status !== "FIGHTING") {
      return {
        correct: false, isCrit: false, damageDealt: 0, damageTaken: 0,
        bossDefeated: false, gameEnded: false, needsUpgradePick: false, correctAnswer: "",
      };
    }

    this.totalTurns += 1;
    this.turnIndexInFloor += 1;
    this.elapsedMs += Math.max(200, responseMs);

    const normalizedInput = answer.trim().toLowerCase();
    const isCorrect = normalizedInput === q.correctAnswer.trim().toLowerCase();

    if (isCorrect) {
      this.correctTurns += 1;
      this.combo += 1;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;

      const isCrit = responseMs <= this.getCritThresholdMs();
      let dmg = q.kind === "SPELLING" ? 35 : 25;
      if (isCrit) dmg = Math.round(dmg * (this.upgrades.has("CRIT_LENS") ? 2.2 : 1.8));
      if (this.upgrades.has("VENGEANCE") && this.missedIds.has(q.word.wordSenseId)) {
        dmg = Math.round(dmg * 2.5);
      }

      if (this.upgrades.has("VAMPIRIC") && this.combo > 0 && this.combo % 4 === 0) {
        this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 20);
      }

      this.bossHp = Math.max(0, this.bossHp - dmg);
      this.score += dmg * 4 + this.combo * 10;
      this.outcomes.push({
        wordSenseId: q.word.wordSenseId,
        outcome: "CLEARED",
        responseMs: Math.round(responseMs),
        mistakes: 0,
      });

      const bossDefeated = this.bossHp === 0;
      if (bossDefeated) {
        if (this.floor >= 5) {
          this.status = "VICTORY";
          return {
            correct: true, isCrit, damageDealt: dmg, damageTaken: 0,
            bossDefeated: true, gameEnded: true, needsUpgradePick: false, correctAnswer: q.correctAnswer,
          };
        }
        this.status = "PICK_UPGRADE";
        return {
          correct: true, isCrit, damageDealt: dmg, damageTaken: 0,
          bossDefeated: true, gameEnded: false, needsUpgradePick: true, correctAnswer: q.correctAnswer,
        };
      }

      this.nextQuestion();
      return {
        correct: true, isCrit, damageDealt: dmg, damageTaken: 0,
        bossDefeated: false, gameEnded: false, needsUpgradePick: false, correctAnswer: q.correctAnswer,
      };
    }

    // Wrong or timeout
    this.combo = 0;
    this.missedIds.add(q.word.wordSenseId);
    this.missedMap.set(q.word.wordSenseId, q.word);
    this.outcomes.push({
      wordSenseId: q.word.wordSenseId,
      outcome: "MISSED",
      responseMs: Math.round(responseMs),
      mistakes: 1,
    });

    let taken = 20 + (this.floor - 1) * 3;
    if (this.aegisActive) {
      taken = 0;
      this.aegisActive = false;
    }

    this.playerHp = Math.max(0, this.playerHp - taken);
    const gameEnded = this.playerHp === 0;
    if (gameEnded) {
      this.status = "DEFEAT";
    } else {
      this.nextQuestion();
    }

    return {
      correct: false, isCrit: false, damageDealt: 0, damageTaken: taken,
      bossDefeated: false, gameEnded, needsUpgradePick: false, correctAnswer: q.correctAnswer,
    };
  }

  public pickUpgrade(id: BossUpgradeId): void {
    if (this.status !== "PICK_UPGRADE") return;
    this.upgrades.add(id);
    if (id === "AEGIS") this.aegisActive = true;
    this.floor += 1;
    this.turnIndexInFloor = 0;
    this.bossName = BOSS_NAMES[this.floor - 1];
    this.bossMaxHp = BOSS_MAX_HP[this.floor - 1];
    this.bossHp = this.bossMaxHp;
    this.status = "FIGHTING";
    this.nextQuestion();
  }

  public getUpgradeChoices(): BossUpgradeInfo[] {
    const available = BOSS_UPGRADES.filter((u) => !this.upgrades.has(u.id));
    return shuffleArray(available.length >= 3 ? available : BOSS_UPGRADES).slice(0, 3);
  }

  public buildResult(): GameSessionResult {
    const accuracyPct =
      this.totalTurns <= 0 ? 100 : Math.round((this.correctTurns / this.totalTurns) * 100);
    return {
      gameType: "VOCAB_BOSS_RUSH",
      score: this.score,
      accuracyPct,
      maxCombo: this.maxCombo,
      stageReached: this.floor,
      durationMs: Math.round(this.elapsedMs),
      metrics: {
        bossesDefeated: this.status === "VICTORY" ? 5 : this.floor - 1,
        upgradesPicked: this.upgrades.size,
      },
      items: [...this.outcomes],
      missedWords: [...this.missedMap.values()],
    };
  }
}
