import type { ShooterThemeId } from "../types/typing-shooter";
import { fetchPronunciationTicket } from "./vocabulary-client";

const PENTATONIC_FREQS = [
  523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51,
];
const CHIT_CLIP_URLS = [
  "/games/word-strike/chit-ne-1.mp3",
  "/games/word-strike/chit-ne-2.mp3",
];
const CROW_CLIP_URL = "/games/word-strike/crow-caw.ogg";

/**
 * Âm thanh 2 lớp không trễ cho Word Strike:
 * - Lớp 1: Web Audio API synth đặc trưng theo Map + AudioBuffer "Chít nè!" preload 0ms cho RUN_AND_SHOOT.
 * - Lớp 2: Phát âm từ vựng qua signed ticket R2 (latest-wins).
 */
export class TypingShooterAudio {
  private ctx: AudioContext | null = null;
  private sfxEnabled = true;
  private voiceEnabled = true;
  private themeId: ShooterThemeId = "FISH_CATCH";
  private currentAudio: HTMLAudioElement | null = null;
  private ticketCache = new Map<string, { url: string; expiresAt: number }>();
  private playRequestSeq = 0;
  private noiseBuffer: AudioBuffer | null = null;
  private chitBuffers: AudioBuffer[] = [];
  private chitLoading = false;
  private currentChitSource: AudioBufferSourceNode | null = null;
  private lastChitAt = 0;
  private crowBuffer: AudioBuffer | null = null;
  private crowLoading = false;
  private crowLoadAttempted = false;
  private currentCrowSource: AudioBufferSourceNode | null = null;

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

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private async preloadChitBuffers(): Promise<void> {
    if (this.chitLoading || this.chitBuffers.length > 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.chitLoading = true;
    try {
      const loaded = await Promise.all(
        CHIT_CLIP_URLS.map(async (url) => {
          const res = await fetch(url);
          if (!res.ok) return null;
          const arr = await res.arrayBuffer();
          return ctx.decodeAudioData(arr);
        })
      );
      this.chitBuffers = loaded.filter((b): b is AudioBuffer => b !== null);
    } catch {
      // Bỏ qua nếu trình duyệt chưa cho decode
    } finally {
      this.chitLoading = false;
    }
  }

  private stopCurrentChit(): void {
    if (this.currentChitSource) {
      try {
        this.currentChitSource.stop();
      } catch {
        // Đã dừng sẵn
      }
      this.currentChitSource = null;
    }
  }

  private async preloadCrowBuffer(): Promise<void> {
    if (this.crowLoading || this.crowLoadAttempted || this.crowBuffer) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.crowLoading = true;
    this.crowLoadAttempted = true;
    try {
      const res = await fetch(CROW_CLIP_URL);
      if (!res.ok) return;
      const arr = await res.arrayBuffer();
      this.crowBuffer = await ctx.decodeAudioData(arr);
    } catch {
      // Safari/iOS không hỗ trợ Ogg Vorbis: chỉ thử 1 lần rồi dùng Web Audio synth fallback.
    } finally {
      this.crowLoading = false;
    }
  }

  private stopCurrentCrow(): void {
    if (this.currentCrowSource) {
      try {
        this.currentCrowSource.stop();
      } catch {
        // Đã dừng sẵn
      }
      this.currentCrowSource = null;
    }
  }

  private playCrowCaw(ctx: AudioContext): void {
    if (!this.crowBuffer) {
      void this.preloadCrowBuffer();
      this.playDuckQuack(ctx);
      return;
    }
    this.stopCurrentCrow();
    const src = ctx.createBufferSource();
    src.buffer = this.crowBuffer;
    const gain = ctx.createGain();
    gain.gain.value = 0.9;
    src.connect(gain);
    gain.connect(ctx.destination);
    src.onended = () => {
      if (this.currentCrowSource === src) this.currentCrowSource = null;
    };
    this.currentCrowSource = src;
    src.start(0, 0, Math.min(this.crowBuffer.duration, 1.3));
  }

  private playChitNe(force = false, combo = 0): void {
    if (!this.sfxEnabled) return;
    if (this.chitBuffers.length === 0) {
      void this.preloadChitBuffers();
      return;
    }
    const nowMs = performance.now();
    if (!force && nowMs - this.lastChitAt < 220) return;
    this.lastChitAt = nowMs;

    const ctx = this.ensureContext();
    if (!ctx) return;

    this.stopCurrentChit();
    const buf = this.chitBuffers[combo % this.chitBuffers.length];
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = 1.0 + (combo % 5) * 0.025;

    const gain = ctx.createGain();
    gain.gain.value = 0.72;

    src.connect(gain);
    gain.connect(ctx.destination);
    src.onended = () => {
      if (this.currentChitSource === src) this.currentChitSource = null;
    };
    this.currentChitSource = src;
    src.start(0);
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
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(freq, now);
    filter.Q.setValueAtTime(q, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.01);
  }

  private playDuckQuack(ctx: AudioContext): void {
    const start = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(260, start);
    osc.frequency.exponentialRampToValueAtTime(145, start + 0.21);

    const formant1 = ctx.createBiquadFilter();
    formant1.type = "bandpass";
    formant1.Q.setValueAtTime(3.6, start);
    formant1.frequency.setValueAtTime(720, start);
    formant1.frequency.exponentialRampToValueAtTime(1550, start + 0.055);
    formant1.frequency.exponentialRampToValueAtTime(620, start + 0.21);

    const formant2 = ctx.createBiquadFilter();
    formant2.type = "bandpass";
    formant2.Q.setValueAtTime(4.5, start);
    formant2.frequency.setValueAtTime(1650, start);
    formant2.frequency.exponentialRampToValueAtTime(2300, start + 0.055);
    formant2.frequency.exponentialRampToValueAtTime(1200, start + 0.21);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.42, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.215);

    osc.connect(formant1);
    osc.connect(formant2);
    formant1.connect(gain);
    formant2.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.22);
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

    const now = ctx.currentTime;
    if (this.themeId === "FISH_CATCH") {
      this.playFilteredNoise(ctx, 900, 1.8, 0.09, 0.045);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(783.99, now + 0.05);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.145);
      return;
    }

    if (this.themeId === "SKY_HUNT") {
      this.playCrowCaw(ctx);
      [659.25, 987.77].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f, now + idx * 0.035);
        gain.gain.setValueAtTime(0.065, now + idx * 0.035);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.035 + 0.14);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.035);
        osc.stop(now + idx * 0.035 + 0.145);
      });
      return;
    }

    // RUN_AND_SHOOT: crisp boom + "Chít nèe~"
    this.playChitNe(true, 1);
    this.playFilteredNoise(ctx, 320, 1.0, 0.12, 0.055);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.145);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playEmp(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.35);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  public playShieldLost(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [180, 120].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, now + idx * 0.09);
      gain.gain.setValueAtTime(0.09, now + idx * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 0.13);
    });
  }

  public playPowerUp(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + idx * 0.055);
      gain.gain.setValueAtTime(0.08, now + idx * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.11);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.12);
    });
  }

  public playWaveUp(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [440, 659.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.075, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.17);
    });
  }

  public playGameOver(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [392, 329.63, 246.94].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);
      gain.gain.setValueAtTime(0.09, now + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.24);
    });
  }

  public playCountdownTick(isGo: boolean): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(isGo ? 880 : 523.25, now);
    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isGo ? 0.16 : 0.08));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (isGo ? 0.17 : 0.09));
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
      if (!result.success || reqId !== this.playRequestSeq) return;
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
