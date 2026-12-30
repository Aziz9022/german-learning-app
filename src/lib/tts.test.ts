import { afterEach, describe, expect, it, vi } from 'vitest';
import { clampPitch, clampRate, getGermanVoices, speakGerman, subscribeToVoices } from './tts';

describe('Web Speech TTS utilities', () => {
  const originalSpeech = window.speechSynthesis;
  const originalUtterance = globalThis.SpeechSynthesisUtterance;

  afterEach(() => {
    Object.defineProperty(window, 'speechSynthesis', {
      value: originalSpeech,
      configurable: true,
    });
    globalThis.SpeechSynthesisUtterance = originalUtterance;
    vi.restoreAllMocks();
  });

  it('clamps rate and pitch within safe bounds', () => {
    expect(clampRate(0.1)).toBe(0.5);
    expect(clampRate(2.5)).toBe(1.5);
    expect(clampPitch(0.1)).toBe(0.5);
    expect(clampPitch(3.0)).toBe(2.0);
  });

  it('filters German voices and prioritizes de-DE', () => {
    const fakeVoices = [
      { lang: 'en-US', name: 'Alex', voiceURI: 'en' },
      { lang: 'de-AT', name: 'Anna', voiceURI: 'de-at' },
      { lang: 'de-DE', name: 'Katja', voiceURI: 'de-de' },
    ] as unknown as SpeechSynthesisVoice[];

    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        getVoices: () => fakeVoices,
        cancel: vi.fn(),
        speak: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
      configurable: true,
    });

    const deVoices = getGermanVoices();
    expect(deVoices.map((v) => v.voiceURI)).toEqual(['de-de', 'de-at']);
  });

  it('falls back cleanly when zero German voices exist and speaks via utterance', () => {
    const speakMock = vi.fn();
    const cancelMock = vi.fn();

    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        getVoices: () => [],
        cancel: cancelMock,
        speak: speakMock,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
      configurable: true,
    });

    class MockUtterance {
      text: string;
      lang = '';
      rate = 1;
      pitch = 1;
      voice: SpeechSynthesisVoice | null = null;
      constructor(text: string) {
        this.text = text;
      }
    }

    globalThis.SpeechSynthesisUtterance = MockUtterance as unknown as typeof SpeechSynthesisUtterance;

    const ok = speakGerman('Hallo Welt', { voiceURI: '', ttsRate: 1.2, ttsPitch: 0.9 });
    expect(ok).toBe(true);
    expect(cancelMock).toHaveBeenCalledTimes(1);
    expect(speakMock).toHaveBeenCalledTimes(1);
    const utterance = speakMock.mock.calls[0][0] as MockUtterance;
    expect(utterance.lang).toBe('de-DE');
    expect(utterance.rate).toBe(1.2);
    expect(utterance.pitch).toBe(0.9);
  });

  it('subscribes and unsubscribes voiceschanged listener cleanly', () => {
    const add = vi.fn();
    const remove = vi.fn();
    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        getVoices: () => [],
        addEventListener: add,
        removeEventListener: remove,
      },
      configurable: true,
    });

    const cb = vi.fn();
    const unsub = subscribeToVoices(cb);
    expect(add).toHaveBeenCalledWith('voiceschanged', cb);
    unsub();
    expect(remove).toHaveBeenCalledWith('voiceschanged', cb);
  });
});
