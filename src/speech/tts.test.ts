import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  computeReadingDelayMs,
  computeSafetyTimeoutMs,
  speakForReply,
  speakMultilingualPrompt,
} from './tts';

interface MockUtterance {
  text: string;
  lang: string;
  voice: unknown;
  rate: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
}

function setupSpeechMock(voices: Array<{ lang: string; name: string }>) {
  const spokenUtterances: MockUtterance[] = [];
  const cancelSpy = vi.fn();

  const synthMock = {
    speaking: false,
    pending: false,
    paused: false,
    getVoices: () => voices as unknown as SpeechSynthesisVoice[],
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    cancel: () => {
      cancelSpy();
      synthMock.speaking = false;
    },
    speak: (utterance: MockUtterance) => {
      synthMock.speaking = true;
      spokenUtterances.push(utterance);
    },
  };

  vi.stubGlobal(
    'SpeechSynthesisUtterance',
    class MockSpeechSynthesisUtterance implements MockUtterance {
      text: string;
      lang = 'en-IN';
      voice: unknown = null;
      rate = 1;
      onstart: (() => void) | null = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(text = '') {
        this.text = text;
      }
    },
  );

  vi.stubGlobal('window', {
    speechSynthesis: synthMock,
    setTimeout: (fn: () => void, ms?: number) => globalThis.setTimeout(fn, ms),
    clearTimeout: (id: number) => globalThis.clearTimeout(id),
  });

  return { synthMock, spokenUtterances, cancelSpy };
}

describe('tts speech timing and safety timeout', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('does not cancel a 12s utterance at 6s and fires onDone only after onend', () => {
    const { synthMock, spokenUtterances, cancelSpy } = setupSpeechMock([
      { lang: 'en-IN', name: 'English IN' },
    ]);

    const onStart = vi.fn();
    const onDone = vi.fn();
    const longReply =
      'Your electricity bill for consumer number 041 234 567 890 is 640 rupees, due on 5 December.';

    speakForReply(longReply, 'en', { onStart, onDone });

    expect(spokenUtterances).toHaveLength(1);
    expect(onStart).toHaveBeenCalledTimes(1);

    // Advance past the old 6s cutoff — speech must still be active and onDone must NOT have fired
    vi.advanceTimersByTime(6500);
    expect(cancelSpy).not.toHaveBeenCalled();
    expect(onDone).not.toHaveBeenCalled();

    // Advance to 11.9s — still waiting for utterance onend
    vi.advanceTimersByTime(5400);
    expect(cancelSpy).not.toHaveBeenCalled();
    expect(onDone).not.toHaveBeenCalled();

    // Utterance completes at 12s
    vi.advanceTimersByTime(100);
    synthMock.speaking = false;
    spokenUtterances[0].onend?.();

    expect(cancelSpy).not.toHaveBeenCalled();
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('uses proportional safety timeout without calling stopSpeaking when onend never arrives', () => {
    const { spokenUtterances, cancelSpy } = setupSpeechMock([
      { lang: 'ta-IN', name: 'Tamil IN' },
    ]);

    const onDone = vi.fn();
    const text = 'உங்கள் 12 இலக்க மின் நுகர்வோர் எண்ணைச் சொல்லுங்கள்.';
    const expectedSafety = computeSafetyTimeoutMs(text);
    expect(expectedSafety).toBeGreaterThanOrEqual(15000);
    expect(expectedSafety).toBeLessThanOrEqual(25000);

    speakForReply(text, 'ta', { onDone });
    expect(spokenUtterances).toHaveLength(1);

    vi.advanceTimersByTime(expectedSafety - 1);
    expect(onDone).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(cancelSpy).not.toHaveBeenCalled();
  });

  it('uses short reading delay when no voice exists and never calls stopSpeaking', () => {
    // Provide only en-IN voice while requesting Hindi -> no matching voice
    const { spokenUtterances, cancelSpy } = setupSpeechMock([
      { lang: 'en-IN', name: 'English IN' },
    ]);

    const onDone = vi.fn();
    const text = 'नमस्ते! मैं सेवाबोल हूँ।';
    const readingDelay = computeReadingDelayMs(text);
    expect(readingDelay).toBeLessThanOrEqual(6000);

    const cancel = speakForReply(text, 'hi', { onDone });
    expect(spokenUtterances).toHaveLength(0);

    vi.advanceTimersByTime(readingDelay - 1);
    expect(onDone).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(cancelSpy).not.toHaveBeenCalled();

    // Calling cancel on a no-voice utterance never invokes speechSynthesis.cancel
    const onDone2 = vi.fn();
    const cancelNoVoice = speakForReply(text, 'hi', { onDone: onDone2 });
    cancelNoVoice();
    vi.advanceTimersByTime(readingDelay + 100);
    expect(onDone2).not.toHaveBeenCalled();
    expect(cancelSpy).not.toHaveBeenCalled();
    cancel();
  });

  it('waits for sequential onend in speakMultilingualPrompt without cancelling at 6s', () => {
    const { spokenUtterances, cancelSpy } = setupSpeechMock([
      { lang: 'ta-IN', name: 'Tamil IN' },
      { lang: 'hi-IN', name: 'Hindi IN' },
      { lang: 'en-IN', name: 'English IN' },
    ]);

    const onDone = vi.fn();
    speakMultilingualPrompt({ onDone });
    expect(spokenUtterances).toHaveLength(1);

    // Even if Tamil segment takes 7s, it must not be cancelled at 6s
    vi.advanceTimersByTime(7000);
    expect(cancelSpy).not.toHaveBeenCalled();
    expect(onDone).not.toHaveBeenCalled();

    spokenUtterances[0].onend?.();
    expect(spokenUtterances).toHaveLength(2);

    spokenUtterances[1].onend?.();
    expect(spokenUtterances).toHaveLength(3);

    spokenUtterances[2].onend?.();
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(cancelSpy).not.toHaveBeenCalled();
  });
});
