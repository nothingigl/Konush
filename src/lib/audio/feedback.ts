'use client';

const SFX_STORAGE_KEY = 'konus_sfx_enabled';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      audioCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => undefined);
  }
  return audioCtx;
}

export function isSfxEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const saved = window.localStorage.getItem(SFX_STORAGE_KEY);
    return saved !== 'false';
  } catch {
    return true;
  }
}

export function setSfxEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SFX_STORAGE_KEY, enabled ? 'true' : 'false');
    window.dispatchEvent(new Event('konus-sfx-change'));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function vibrate(pattern: number | number[]): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  if (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  ) {
    return;
  }
  try {
    navigator.vibrate(pattern);
  } catch {
    // Ignore unsupported vibration
  }
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.06,
  delaySec = 0,
): void {
  if (!isSfxEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Ignore Web Audio errors in locked browsers
  }
}

/** Crisp tiny click for tile taps and option selection */
export function triggerTapFeedback(): void {
  vibrate(8);
  playTone(540, 0.055, 'triangle', 0.035);
}

/** Warm marimba-like rising interval for correct answers */
export function triggerSuccessFeedback(): void {
  vibrate([12, 24, 18]);
  playTone(523.25, 0.14, 'triangle', 0.07, 0);
  playTone(659.25, 0.18, 'triangle', 0.065, 0.065);
  playTone(783.99, 0.24, 'sine', 0.055, 0.13);
}

/** Soft warm nudge for almost-correct answers */
export function triggerAlmostFeedback(): void {
  vibrate(14);
  playTone(440, 0.12, 'triangle', 0.05, 0);
  playTone(523.25, 0.16, 'triangle', 0.045, 0.08);
}

/** Gentle low double pulse for incorrect answers */
export function triggerErrorFeedback(): void {
  vibrate([24, 30, 24]);
  playTone(230, 0.15, 'triangle', 0.055, 0);
  playTone(190, 0.22, 'triangle', 0.05, 0.085);
}

/** Cheerful short fanfare on lesson completion */
export function triggerCelebrateFeedback(): void {
  vibrate([16, 30, 16, 30, 28]);
  playTone(523.25, 0.15, 'triangle', 0.07, 0);
  playTone(659.25, 0.15, 'triangle', 0.07, 0.09);
  playTone(783.99, 0.18, 'triangle', 0.07, 0.18);
  playTone(1046.5, 0.36, 'sine', 0.065, 0.27);
}
