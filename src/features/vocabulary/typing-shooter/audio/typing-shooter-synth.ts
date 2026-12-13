export function playToneNotes(
  ctx: AudioContext,
  notes: number[],
  type: OscillatorType,
  stepSec: number,
  durSec: number,
  peakGain: number,
): void {
  const now = ctx.currentTime;
  notes.forEach((freq, idx) => {
    const start = now + idx * stepSec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(peakGain, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + durSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + durSec + 0.015);
  });
}

export function playFrequencySweep(
  ctx: AudioContext,
  type: OscillatorType,
  startFreq: number,
  endFreq: number,
  durSec: number,
  peakGain: number,
): void {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(startFreq, now);
  osc.frequency.exponentialRampToValueAtTime(endFreq, now + durSec);
  gain.gain.setValueAtTime(peakGain, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + durSec + 0.02);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durSec + 0.03);
}

export function playDuckQuackSynth(ctx: AudioContext): void {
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

export function playBandpassNoise(
  ctx: AudioContext,
  noiseBuffer: AudioBuffer,
  freq: number,
  q: number,
  duration: number,
  gainVal: number,
): void {
  const now = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;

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
