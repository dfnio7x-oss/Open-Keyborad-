import { SoundVolume } from '../types/keyboard';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

const VOLUME_MAP: Record<SoundVolume, number> = {
  low: 0.08,
  medium: 0.16,
  high: 0.28,
};

export type KeyClickKind = 'char' | 'space' | 'delete' | 'modifier';

export function unlockAudioContext(): boolean {
  const ctx = getAudioContext();
  return Boolean(ctx);
}

export function playKeySound(enabled: boolean, volume: SoundVolume, kind: KeyClickKind = 'char') {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const gainLevel = VOLUME_MAP[volume] ?? 0.16;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    filter.type = 'bandpass';
    if (kind === 'delete') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(170, now + 0.022);
      filter.frequency.setValueAtTime(750, now);
    } else if (kind === 'space' || kind === 'modifier') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(680, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.018);
      filter.frequency.setValueAtTime(980, now);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1180, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.014);
      filter.frequency.setValueAtTime(1650, now);
    }

    filter.Q.setValueAtTime(1.4, now);
    gain.gain.setValueAtTime(gainLevel, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.024);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.026);
  } catch {
    // Ignore audio errors
  }
}

export function triggerHapticFeedback(enabled: boolean, pattern: 'light' | 'medium' = 'light') {
  if (!enabled) return;
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern === 'medium' ? 14 : 7);
    } catch {
      // Ignore vibration errors
    }
  }
}
