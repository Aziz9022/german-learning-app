import type { GeminiTtsModel, UserSettings, VoiceEngine } from '../types/appState';
import { synthesizeGeminiSpeech } from './geminiTts';
import { loadGeminiApiKey } from './storage';

export interface TtsSpeakOptions {
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
  onNotice?: (message: string) => void;
}

export type TtsSettingsLike = Pick<UserSettings, 'voiceURI' | 'ttsRate' | 'ttsPitch'> & {
  voiceEngine?: VoiceEngine;
  geminiModel?: GeminiTtsModel;
  geminiVoice?: string;
};

type TtsNoticeListener = (message: string) => void;
const noticeListeners = new Set<TtsNoticeListener>();

let activePlaybackToken = 0;
let activeAudioElement: HTMLAudioElement | null = null;
let activeObjectUrl: string | null = null;

export function subscribeToTtsNotice(listener: TtsNoticeListener): () => void {
  noticeListeners.add(listener);
  return () => {
    noticeListeners.delete(listener);
  };
}

function emitTtsNotice(message: string, callbacks?: TtsSpeakOptions): void {
  callbacks?.onNotice?.(message);
  for (const listener of noticeListeners) {
    listener(message);
  }
}

export function isTtsSupported(): boolean {
  return typeof window !== 'undefined' && Boolean(window.speechSynthesis);
}

export function clampRate(rate: number): number {
  if (!Number.isFinite(rate)) return 1.0;
  return Math.min(1.5, Math.max(0.5, Number(rate.toFixed(2))));
}

export function clampPitch(pitch: number): number {
  if (!Number.isFinite(pitch)) return 1.0;
  return Math.min(2.0, Math.max(0.5, Number(pitch.toFixed(2))));
}

export function getGermanVoices(): SpeechSynthesisVoice[] {
  if (!isTtsSupported()) return [];
  try {
    const voices = window.speechSynthesis.getVoices();
    return voices
      .filter((voice) => voice.lang.toLowerCase().startsWith('de'))
      .sort((a, b) => {
        if (a.lang === 'de-DE' && b.lang !== 'de-DE') return -1;
        if (b.lang === 'de-DE' && a.lang !== 'de-DE') return 1;
        return a.name.localeCompare(b.name);
      });
  } catch {
    return [];
  }
}

export function subscribeToVoices(onVoicesUpdated: () => void): () => void {
  if (!isTtsSupported()) return () => {};
  const synth = window.speechSynthesis;
  if (typeof synth.addEventListener === 'function') {
    synth.addEventListener('voiceschanged', onVoicesUpdated);
    return () => synth.removeEventListener('voiceschanged', onVoicesUpdated);
  }
  const previous = synth.onvoiceschanged;
  synth.onvoiceschanged = onVoicesUpdated;
  return () => {
    if (synth.onvoiceschanged === onVoicesUpdated) {
      synth.onvoiceschanged = previous ?? null;
    }
  };
}

function cleanupGeminiAudioElement(): void {
  if (activeAudioElement) {
    try {
      activeAudioElement.pause();
      activeAudioElement.src = '';
    } catch {
      // Ignore cleanup errors
    }
    activeAudioElement = null;
  }
  if (activeObjectUrl) {
    try {
      URL.revokeObjectURL(activeObjectUrl);
    } catch {
      // Ignore cleanup errors
    }
    activeObjectUrl = null;
  }
}

export function stopSpeaking(): void {
  activePlaybackToken += 1;
  cleanupGeminiAudioElement();
  if (!isTtsSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore errors from browser speech engine teardown
  }
}

export function getActiveVoiceLabel(settings: TtsSettingsLike): string {
  const hasKey = Boolean(loadGeminiApiKey());
  if (settings.voiceEngine === 'gemini' && hasKey) {
    return `Gemini · ${settings.geminiVoice || 'Puck'}`;
  }
  const germanVoices = getGermanVoices();
  const chosen = settings.voiceURI
    ? germanVoices.find((v) => v.voiceURI === settings.voiceURI)
    : germanVoices[0];
  if (chosen?.name) {
    return `Local · ${chosen.name}`;
  }
  return 'Local · de-DE';
}

export function speakLocalGerman(
  text: string,
  settings: TtsSettingsLike,
  callbacks?: TtsSpeakOptions,
): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (!isTtsSupported() || typeof SpeechSynthesisUtterance === 'undefined') {
    callbacks?.onError?.('Web Speech synthesis is not supported in this browser.');
    return false;
  }

  try {
    const synth = window.speechSynthesis;
    synth.cancel();

    const utterance = new SpeechSynthesisUtterance(trimmed);
    utterance.lang = 'de-DE';
    utterance.rate = clampRate(settings.ttsRate);
    utterance.pitch = clampPitch(settings.ttsPitch);

    const germanVoices = getGermanVoices();
    const selectedVoice = settings.voiceURI
      ? germanVoices.find((v) => v.voiceURI === settings.voiceURI)
      : undefined;

    if (selectedVoice) {
      utterance.voice = selectedVoice;
    } else if (germanVoices.length > 0) {
      utterance.voice = germanVoices[0];
    }

    if (callbacks?.onStart) {
      utterance.onstart = () => callbacks.onStart?.();
    }
    if (callbacks?.onEnd) {
      utterance.onend = () => callbacks.onEnd?.();
    }
    utterance.onerror = () => {
      callbacks?.onError?.('Unable to play speech with the selected voice.');
      callbacks?.onEnd?.();
    };

    synth.speak(utterance);
    return true;
  } catch {
    callbacks?.onError?.('Speech synthesis failed in this browser.');
    return false;
  }
}

async function playAudioBlob(
  blob: Blob,
  rate: number,
  token: number,
  callbacks?: TtsSpeakOptions,
): Promise<void> {
  if (typeof Audio === 'undefined' || typeof URL.createObjectURL !== 'function') {
    throw new Error('Browser Audio playback unavailable');
  }

  const objectUrl = URL.createObjectURL(blob);
  const audio = new Audio(objectUrl);
  audio.playbackRate = clampRate(rate);

  activeAudioElement = audio;
  activeObjectUrl = objectUrl;

  await new Promise<void>((resolve, reject) => {
    audio.onended = () => {
      cleanupGeminiAudioElement();
      callbacks?.onEnd?.();
      resolve();
    };
    audio.onerror = () => {
      cleanupGeminiAudioElement();
      reject(new Error('Audio element failed to decode Gemini speech'));
    };

    if (token !== activePlaybackToken) {
      cleanupGeminiAudioElement();
      resolve();
      return;
    }

    callbacks?.onStart?.();
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch((err: unknown) => {
        cleanupGeminiAudioElement();
        reject(err instanceof Error ? err : new Error('Audio playback rejected'));
      });
    }
  });
}

export function speakGerman(
  text: string,
  settings: TtsSettingsLike,
  callbacks?: TtsSpeakOptions,
): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;

  stopSpeaking();
  const token = activePlaybackToken;

  if (settings.voiceEngine !== 'gemini') {
    return speakLocalGerman(trimmed, settings, callbacks);
  }

  const apiKey = loadGeminiApiKey();
  if (!apiKey) {
    emitTtsNotice(
      'Gemini API key not set — fell back to local German voice.',
      callbacks,
    );
    return speakLocalGerman(trimmed, settings, callbacks);
  }

  const model = settings.geminiModel ?? 'gemini-3.8-flash-lite-tts';
  const voiceName = settings.geminiVoice || 'Puck';

  callbacks?.onStart?.();
  void synthesizeGeminiSpeech(trimmed, { apiKey, model, voiceName })
    .then((blob) => {
      if (token !== activePlaybackToken) return;
      return playAudioBlob(blob, settings.ttsRate, token, callbacks);
    })
    .catch((err: unknown) => {
      if (token !== activePlaybackToken) return;
      const reason = err instanceof Error ? err.message : 'Gemini TTS unavailable';
      emitTtsNotice(`${reason} — fell back to local German voice.`, callbacks);
      speakLocalGerman(trimmed, settings, callbacks);
    });

  return true;
}

export const speak = speakGerman;
