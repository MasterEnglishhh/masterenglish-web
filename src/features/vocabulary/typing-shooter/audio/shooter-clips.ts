import { playDuckQuackSynth } from "./typing-shooter-synth";
const CHIT_CLIP_URLS = [
  "/games/word-strike/chit-ne-1.mp3",
  "/games/word-strike/chit-ne-2.mp3",
];
const CROW_CLIP_URL = "/games/word-strike/crow-caw.ogg";
export class ShooterClips {
  protected ctx: AudioContext | null = null;
  protected sfxEnabled = true;
  protected chitBuffers: AudioBuffer[] = [];
  protected chitLoading = false;
  protected currentChitSource: AudioBufferSourceNode | null = null;
  protected lastChitAt = 0;
  protected crowBuffer: AudioBuffer | null = null;
  protected crowLoading = false;
  protected crowLoadAttempted = false;
  protected currentCrowSource: AudioBufferSourceNode | null = null;

  protected ensureContext(): AudioContext | null {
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

  protected async preloadChitBuffers(): Promise<void> {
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

  protected stopCurrentChit(): void {
    if (this.currentChitSource) {
      try {
        this.currentChitSource.stop();
      } catch {
        // Đã dừng sẵn
      }
      this.currentChitSource = null;
    }
  }

  protected async preloadCrowBuffer(): Promise<void> {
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

  protected stopCurrentCrow(): void {
    if (this.currentCrowSource) {
      try {
        this.currentCrowSource.stop();
      } catch {
        // Đã dừng sẵn
      }
      this.currentCrowSource = null;
    }
  }

  protected playCrowCaw(ctx: AudioContext): void {
    if (!this.crowBuffer) {
      void this.preloadCrowBuffer();
      playDuckQuackSynth(ctx);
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

  protected playChitNe(force = false, combo = 0): void {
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
}
