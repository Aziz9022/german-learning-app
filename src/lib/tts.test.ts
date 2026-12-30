import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearGeminiAudioCache,
  encodeBytesToBase64,
  FALLBACK_GEMINI_VOICES,
  fetchGeminiVoices,
  getCachedGeminiAudio,
  pcm16ToWavBytes,
  synthesizeGeminiSpeech,
} from './geminiTts';
import { clearGeminiApiKey, saveGeminiApiKey } from './storage';
import {
  clampPitch,
  clampRate,
  getActiveVoiceLabel,
  getGermanVoices,
  speakGerman,
  subscribeToTtsNotice,
  subscribeToVoices,
} from './tts';

describe('Web Speech & Gemini BYOK TTS utilities', () => {
  const originalSpeech = window.speechSynthesis;
  const originalUtterance = globalThis.SpeechSynthesisUtterance;

  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    clearGeminiAudioCache();
    clearGeminiApiKey();
  });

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
    expect(cancelMock).toHaveBeenCalled();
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

  it('fetches prebuilt voices dynamically and falls back cleanly on HTTP error', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        voices: [
          { name: 'voices/Orus', displayName: 'Orus' },
          { name: 'voices/Puck', displayName: 'Puck' },
        ],
      }),
    } as Response);

    const okRes = await fetchGeminiVoices('AIza-valid');
    expect(okRes.fromApi).toBe(true);
    expect(okRes.voices[0].name).toBe('Orus');

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 403,
    } as Response);

    const failRes = await fetchGeminiVoices('AIza-bad');
    expect(failRes.fromApi).toBe(false);
    expect(failRes.voices).toEqual(FALLBACK_GEMINI_VOICES);
  });

  it('wraps PCM audio in a WAV RIFF header and caches Gemini TTS responses by model + voice + text', async () => {
    const pcmSample = new Uint8Array([0, 1, 2, 3]);
    const wav = pcm16ToWavBytes(pcmSample, 24000);
    expect(String.fromCharCode(...wav.slice(0, 4))).toBe('RIFF');
    expect(String.fromCharCode(...wav.slice(8, 12))).toBe('WAVE');

    const b64Pcm = encodeBytesToBase64(pcmSample);
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [{ inlineData: { data: b64Pcm, mimeType: 'audio/L16;rate=24000' } }],
            },
          },
        ],
      }),
    } as Response);

    const blob1 = await synthesizeGeminiSpeech('Guten Morgen', {
      apiKey: 'AIza-key',
      model: 'gemini-3.8-flash-lite-tts',
      voiceName: 'Puck',
    });
    expect(blob1.type).toBe('audio/wav');
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    // Verify verbatim transcript only + speechMetadata style (no spoken instruction prefix)
    const reqInit = fetchSpy.mock.calls[0][1] as RequestInit;
    const reqBody = JSON.parse(String(reqInit.body)) as {
      contents: Array<{
        parts: Array<{ text: string; speechMetadata?: { style?: string } }>;
      }>;
    };
    expect(reqBody.contents[0].parts[0].text).toBe('Guten Morgen');
    expect(reqBody.contents[0].parts[0].speechMetadata?.style).toBe('natural, clear');

    // Second call with identical parameters uses cache without calling fetch again
    const blob2 = await synthesizeGeminiSpeech('Guten Morgen', {
      apiKey: 'AIza-key',
      model: 'gemini-3.8-flash-lite-tts',
      voiceName: 'Puck',
    });
    expect(blob2.size).toBe(blob1.size);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(getCachedGeminiAudio('gemini-3.8-flash-lite-tts', 'Puck', 'Guten Morgen')).not.toBeNull();
  });

  it('falls back to local Web Speech API automatically when Gemini key is missing or returns 429', async () => {
    const speakMock = vi.fn();
    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        getVoices: () => [{ lang: 'de-DE', name: 'Katja', voiceURI: 'de-de' }],
        cancel: vi.fn(),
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

    const notices: string[] = [];
    const unsub = subscribeToTtsNotice((msg) => notices.push(msg));

    // 1. Missing key -> immediate local fallback + active label falls back to Local
    expect(
      getActiveVoiceLabel({
        voiceEngine: 'gemini',
        geminiVoice: 'Puck',
        voiceURI: '',
        ttsRate: 1,
        ttsPitch: 1,
      }),
    ).toBe('Local · Katja');

    speakGerman('Hallo', {
      voiceEngine: 'gemini',
      geminiModel: 'gemini-3.8-flash-lite-tts',
      geminiVoice: 'Puck',
      voiceURI: '',
      ttsRate: 1,
      ttsPitch: 1,
    });
    expect(speakMock).toHaveBeenCalledTimes(1);
    expect(notices[0]).toMatch(/key not set/i);

    // 2. Saved key + 429 quota error -> falls back cleanly to local de-DE
    saveGeminiApiKey('AIza-test');
    expect(
      getActiveVoiceLabel({
        voiceEngine: 'gemini',
        geminiVoice: 'Puck',
        voiceURI: '',
        ttsRate: 1,
        ttsPitch: 1,
      }),
    ).toBe('Gemini · Puck');

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 429,
    } as Response);

    speakGerman('Danke sehr', {
      voiceEngine: 'gemini',
      geminiModel: 'gemini-3.8-flash-tts',
      geminiVoice: 'Puck',
      voiceURI: '',
      ttsRate: 1,
      ttsPitch: 1,
    });

    await vi.waitFor(() => {
      expect(speakMock).toHaveBeenCalledTimes(2);
      expect(notices.some((n) => /429/.test(n))).toBe(true);
    });

    unsub();
  });
});
