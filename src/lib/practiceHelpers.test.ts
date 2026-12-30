import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  calculateSpeechSimilarity,
  evaluateBotReply,
  normalizeGermanText,
} from './practiceHelpers';
import { createGermanRecognizer, isSttSupported } from './stt';

describe('practiceHelpers', () => {
  it('normalizes punctuation and sharp s consistently', () => {
    expect(normalizeGermanText('Ich heiße Alex!')).toBe('ich heisse alex');
  });

  it('matches expected bot patterns including umlaut-folded inputs', () => {
    expect(evaluateBotReply('Ich moechte einen Kaffee, bitte!', ['möchte', 'tee'])).toEqual({
      matched: true,
      matchedPattern: 'möchte',
    });

    expect(evaluateBotReply('Das Wetter ist schön', ['kaffee', 'tee'])).toEqual({
      matched: false,
    });
  });

  it('scores German speech similarity accurately across exact, partial, and poor matches', () => {
    expect(calculateSpeechSimilarity('Guten Tag! Ich möchte einen Kaffee, bitte.', 'Guten Tag! Ich möchte einen Kaffee, bitte.')).toEqual({
      score: 100,
      verdict: 'excellent',
    });

    const good = calculateSpeechSimilarity(
      'Guten Tag ich moechte ein Kaffee',
      'Guten Tag! Ich möchte einen Kaffee, bitte.',
    );
    expect(good.score).toBeGreaterThanOrEqual(55);

    const poor = calculateSpeechSimilarity('Hallo Bahnhof', 'Die neue Studie stellt Annahmen in Frage.');
    expect(poor.verdict).toBe('try-again');
  });
});

describe('Web Speech STT wrapper', () => {
  const win = window as unknown as {
    SpeechRecognition?: unknown;
    webkitSpeechRecognition?: unknown;
  };
  const origSR = win.SpeechRecognition;
  const origWebkit = win.webkitSpeechRecognition;

  afterEach(() => {
    win.SpeechRecognition = origSR;
    win.webkitSpeechRecognition = origWebkit;
    vi.restoreAllMocks();
  });

  it('reports unsupported cleanly when SpeechRecognition is missing', () => {
    delete win.SpeechRecognition;
    delete win.webkitSpeechRecognition;

    expect(isSttSupported()).toBe(false);
    expect(
      createGermanRecognizer({
        onTranscript: vi.fn(),
        onError: vi.fn(),
        onEnd: vi.fn(),
      }),
    ).toBeNull();
  });

  it('configures de-DE recognizer and handles permission-denied errors', () => {
    const startMock = vi.fn();
    const mockInstance: {
      lang: string;
      interimResults: boolean;
      continuous: boolean;
      maxAlternatives: number;
      onerror: ((e: { error: string }) => void) | null;
      onresult: ((e: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
      onend: (() => void) | null;
      start: () => void;
      stop: () => void;
      abort: () => void;
    } = {
      lang: '',
      interimResults: false,
      continuous: false,
      maxAlternatives: 1,
      onresult: null,
      onerror: null,
      onend: null,
      start: startMock,
      stop: vi.fn(),
      abort: vi.fn(),
    };

    function MockRecognition() {
      return mockInstance;
    }

    win.webkitSpeechRecognition = MockRecognition;
    expect(isSttSupported()).toBe(true);

    const onTranscript = vi.fn();
    const onError = vi.fn();
    const handle = createGermanRecognizer({
      onTranscript,
      onError,
      onEnd: vi.fn(),
    });

    expect(handle).not.toBeNull();
    handle!.start();
    expect(startMock).toHaveBeenCalledTimes(1);
    expect(mockInstance.lang).toBe('de-DE');

    mockInstance.onresult?.({
      results: [{ isFinal: true, 0: { transcript: 'Guten Tag' } }],
    });
    expect(onTranscript).toHaveBeenCalledWith('Guten Tag', true);

    mockInstance.onerror?.({ error: 'not-allowed' });
    expect(onError).toHaveBeenCalledWith(expect.stringContaining('denied'), true);
  });
});
