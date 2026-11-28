/**
 * Plays a short audible beep (~150ms) via a WebAudio oscillator to cue hands-free listening.
 * Looks up AudioContext lazily at call time and never throws or blocks if audio is unavailable.
 */
export function playListenBeep(durationMs = 150): {
  promise: Promise<void>;
  cancel: () => void;
} {
  if (typeof window === 'undefined') {
    return { promise: Promise.resolve(), cancel: () => {} };
  }

  let timerId: number | null = null;
  let audioCtx: AudioContext | null = null;
  let oscillator: OscillatorNode | null = null;
  let cancelled = false;

  const cleanup = () => {
    if (timerId !== null) {
      window.clearTimeout(timerId);
      timerId = null;
    }
    try {
      oscillator?.stop();
    } catch {
      // Ignore already-stopped oscillator
    }
    try {
      oscillator?.disconnect();
    } catch {
      // Ignore disconnect errors
    }
    oscillator = null;
    if (audioCtx && audioCtx.state !== 'closed') {
      void audioCtx.close().catch(() => {});
    }
    audioCtx = null;
  };

  const AudioCtx =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;

  if (!AudioCtx) {
    return { promise: Promise.resolve(), cancel: () => {} };
  }

  const promise = new Promise<void>((resolve) => {
    try {
      audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') {
        void audioCtx.resume().catch(() => {});
      }

      oscillator = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(740, audioCtx.currentTime);

      const durationSec = durationMs / 1000;
      gain.gain.setValueAtTime(0.001, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.08, audioCtx.currentTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + durationSec);

      oscillator.connect(gain);
      gain.connect(audioCtx.destination);

      oscillator.start();
      oscillator.stop(audioCtx.currentTime + durationSec);

      timerId = window.setTimeout(() => {
        timerId = null;
        cleanup();
        resolve();
      }, durationMs);
    } catch {
      cleanup();
      resolve();
    }
  });

  return {
    promise,
    cancel: () => {
      if (cancelled) return;
      cancelled = true;
      cleanup();
    },
  };
}
