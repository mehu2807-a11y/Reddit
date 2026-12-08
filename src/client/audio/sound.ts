let audioCtx: AudioContext | null = null;

function ensureContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

function playPaperNoise(durationMs: number, centerHz: number, gainLevel: number): void {
  const ctx = ensureContext();
  if (!ctx) return;

  const sampleCount = Math.max(1, Math.floor((ctx.sampleRate * durationMs) / 1000));
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const channel = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i += 1) {
    const t = i / sampleCount;
    const envelope = Math.sin(Math.PI * t) * (1 - t * 0.45);
    channel[i] = (Math.random() * 2 - 1) * envelope;
  }

  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = centerHz;
  filter.Q.value = 1.6;

  const gain = ctx.createGain();
  gain.gain.value = Math.min(0.25, gainLevel);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start();
}

export function playFoldSound(enabled: boolean): void {
  if (!enabled) return;
  playPaperNoise(120, 2100, 0.24);
}

export function playUndoSound(enabled: boolean): void {
  if (!enabled) return;
  playPaperNoise(85, 1450, 0.16);
}

export function playWinSound(enabled: boolean): void {
  if (!enabled) return;
  const ctx = ensureContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [523.25, 659.25];
  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + idx * 0.11);

    gain.gain.setValueAtTime(0.001, now + idx * 0.11);
    gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.11 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.34);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + idx * 0.11);
    osc.stop(now + idx * 0.11 + 0.36);
  });
}

export function vibrateFold(reducedMotion: boolean): void {
  if (reducedMotion || typeof navigator === 'undefined') return;
  navigator.vibrate?.(8);
}

export function vibrateWin(reducedMotion: boolean): void {
  if (reducedMotion || typeof navigator === 'undefined') return;
  navigator.vibrate?.([10, 40, 10]);
}
