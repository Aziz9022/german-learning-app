import type { UserSettings } from '../types/appState';

export interface TtsSpeakOptions {
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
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

export function stopSpeaking(): void {
  if (!isTtsSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore errors from browser speech engine teardown
  }
}

export function speakGerman(
  text: string,
  settings: Pick<UserSettings, 'voiceURI' | 'ttsRate' | 'ttsPitch'>,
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
