import type { ShooterThemeId } from "../model/typing-shooter";
import {
  playBandpassNoise,
  playFrequencySweep,
  playToneNotes,
} from "./typing-shooter-synth";
import { fetchPronunciationTicket } from "../../shared/vocabulary.api";
import { ShooterClips } from "./shooter-clips";

const PENTATONIC_FREQS = [
  523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51,
];
/**
 * Âm thanh 2 lớp không trễ cho Word Strike:
 * - Lớp 1: Web Audio API synth đặc trưng theo Map + AudioBuffer "Chít nè!" preload 0ms cho RUN_AND_SHOOT.
 * - Lớp 2: Phát âm từ vựng qua signed ticket R2 (latest-wins).
 */
export class TypingShooterAudio extends ShooterClips {
  private voiceEnabled = true;
  private themeId: ShooterThemeId = "FISH_CATCH";
  private currentAudio: HTMLAudioElement | null = null;
  private ticketCache = new Map<string, { url: string; expiresAt: number }>();
  private playRequestSeq = 0;
  private noiseBuffer: AudioBuffer | null = null;
  public setTheme(themeId: ShooterThemeId): void {
    this.themeId = themeId;
    if (themeId === "RUN_AND_SHOOT") {
      void this.preloadChitBuffers();
    } else if (themeId === "SKY_HUNT") {
      void this.preloadCrowBuffer();
    }
  }

  public setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
    if (!enabled) {
      this.stopCurrentChit();
      this.stopCurrentCrow();
    }
  }

  public setVoiceEnabled(enabled: boolean): void {
    this.voiceEnabled = enabled;
    if (!enabled && this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio = null;
    }
  }

  private playFilteredNoise(
    ctx: AudioContext,
    freq: number,
    q: number,
    duration: number,
    gainVal: number
  ): void {
    if (!this.noiseBuffer) {
      const len = Math.floor(ctx.sampleRate * 0.25);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buf;
    }
    playBandpassNoise(ctx, this.noiseBuffer, freq, q, duration, gainVal);
  }

  public playHit(combo: number): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const freq = PENTATONIC_FREQS[combo % PENTATONIC_FREQS.length];

    if (this.themeId === "FISH_CATCH") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq * 0.88, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.24, now + 0.055);
      gain.gain.setValueAtTime(0.085, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.068);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.072);
      return;
    }

    if (this.themeId === "SKY_HUNT") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq * 1.05, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.85, now + 0.06);
      gain.gain.setValueAtTime(0.075, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.068);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.072);
      this.playFilteredNoise(ctx, 2200, 2.5, 0.035, 0.03);
      return;
    }

    // RUN_AND_SHOOT: punchy cannon thump on hit (voice clip plays on clear)
    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.type = "sine";
    thump.frequency.setValueAtTime(190, now);
    thump.frequency.exponentialRampToValueAtTime(68, now + 0.05);
    thumpGain.gain.setValueAtTime(0.085, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    thump.connect(thumpGain);
    thumpGain.connect(ctx.destination);
    thump.start(now);
    thump.stop(now + 0.06);
  }

  public playMiss(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(85, now + 0.08);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  public playClear(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (this.themeId === "FISH_CATCH") {
      this.playFilteredNoise(ctx, 900, 1.8, 0.09, 0.045);
      playToneNotes(ctx, [523.25, 783.99], "sine", 0.05, 0.09, 0.08);
      return;
    }

    if (this.themeId === "SKY_HUNT") {
      this.playCrowCaw(ctx);
      playToneNotes(ctx, [659.25, 987.77], "triangle", 0.035, 0.14, 0.065);
      return;
    }

    // RUN_AND_SHOOT: crisp boom + "Chít nèe~"
    this.playChitNe(true, 1);
    this.playFilteredNoise(ctx, 320, 1.0, 0.12, 0.055);
    playFrequencySweep(ctx, "sine", 120, 42, 0.14, 0.1);
  }

  public playEmp(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (ctx) playFrequencySweep(ctx, "sawtooth", 520, 90, 0.35, 0.11);
  }

  public playShieldLost(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (ctx) playToneNotes(ctx, [180, 120], "sawtooth", 0.09, 0.12, 0.09);
  }

  public playPowerUp(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (ctx)
      playToneNotes(
        ctx,
        [523.25, 659.25, 783.99],
        "triangle",
        0.055,
        0.11,
        0.08
      );
  }

  public playWaveUp(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (ctx) playToneNotes(ctx, [440, 659.25], "sine", 0.08, 0.16, 0.075);
  }

  public playGameOver(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (ctx)
      playToneNotes(ctx, [392, 329.63, 246.94], "triangle", 0.12, 0.22, 0.09);
  }

  public playCountdownTick(isGo: boolean): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (ctx)
      playToneNotes(
        ctx,
        [isGo ? 880 : 523.25],
        "sine",
        0,
        isGo ? 0.16 : 0.08,
        0.075
      );
  }

  public playPronunciation(audioUrl: string | null): void {
    if (!this.voiceEnabled || !audioUrl || typeof Audio === "undefined") return;
    void this.resolveAndPlay(audioUrl);
  }

  private async resolveAndPlay(audioUrl: string): Promise<void> {
    const reqId = ++this.playRequestSeq;
    const now = Date.now();
    const cached = this.ticketCache.get(audioUrl);
    let signedUrl = cached && cached.expiresAt > now ? cached.url : undefined;
    if (!signedUrl) {
      if (cached) this.ticketCache.delete(audioUrl);
      const result = await fetchPronunciationTicket(audioUrl);
      if (!result.ok || reqId !== this.playRequestSeq) return;
      try {
        const parsed = new URL(result.data.url);
        if (parsed.protocol !== "https:") return;
        signedUrl = parsed.toString();
      } catch {
        return;
      }
      this.ticketCache.set(audioUrl, {
        url: signedUrl,
        expiresAt: now + 50_000,
      });
    }
    if (!this.voiceEnabled || reqId !== this.playRequestSeq) return;
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio = null;
    }
    const audio = new Audio(signedUrl);
    audio.volume = 0.85;
    this.currentAudio = audio;
    void audio.play().catch(() => {
      this.ticketCache.delete(audioUrl);
    });
  }

  public dispose(): void {
    this.playRequestSeq += 1;
    this.voiceEnabled = false;
    this.sfxEnabled = false;
    this.stopCurrentChit();
    this.stopCurrentCrow();
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio = null;
    }
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
