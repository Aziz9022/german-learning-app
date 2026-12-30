import type { GeminiTtsModel } from '../types/appState';

export interface GeminiVoiceOption {
  name: string;
  label: string;
  description?: string;
}

export const GEMINI_TTS_MODELS: Array<{
  id: GeminiTtsModel;
  label: string;
  description: string;
}> = [
  {
    id: 'gemini-3.8-flash-lite-tts',
    label: 'gemini-3.8-flash-lite-tts (Default · Faster / High Volume)',
    description: 'Lower latency and higher quota allowance for flashcards and dialogue drills.',
  },
  {
    id: 'gemini-3.8-flash-tts',
    label: 'gemini-3.8-flash-tts (Expressive)',
    description: 'Richer prosody and expressive cadence for reading and Tutor role-plays.',
  },
];

export const FALLBACK_GEMINI_VOICES: GeminiVoiceOption[] = [
  { name: 'Puck', label: 'Puck', description: 'Upbeat & friendly' },
  { name: 'Charon', label: 'Charon', description: 'Calm & informative' },
  { name: 'Kore', label: 'Kore', description: 'Clear & firm' },
  { name: 'Fenrir', label: 'Fenrir', description: 'Warm & energetic' },
  { name: 'Aoede', label: 'Aoede', description: 'Natural & breezy' },
  { name: 'Leda', label: 'Leda', description: 'Light & clear' },
  { name: 'Orus', label: 'Orus', description: 'Measured & crisp' },
  { name: 'Zephyr', label: 'Zephyr', description: 'Bright & conversational' },
];

const SESSION_CACHE_KEY = 'de_app_gemini_tts_cache_v2';
const MAX_MEMORY_CACHE = 80;
const MAX_SESSION_ITEMS = 20;
const MAX_SESSION_ITEM_BYTES = 180_000;

const memoryAudioCache = new Map<string, Blob>();

function buildCacheKey(model: GeminiTtsModel, voiceName: string, text: string): string {
  return `${model}::${voiceName.trim() || 'Puck'}::${text.trim()}`;
}

export function clearGeminiAudioCache(): void {
  memoryAudioCache.clear();
  try {
    window.sessionStorage.removeItem(SESSION_CACHE_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export function getCachedGeminiAudio(
  model: GeminiTtsModel,
  voiceName: string,
  text: string,
): Blob | null {
  const key = buildCacheKey(model, voiceName, text);
  const memHit = memoryAudioCache.get(key);
  if (memHit) return memHit;

  try {
    const raw = window.sessionStorage.getItem(SESSION_CACHE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, { b64: string; mime: string }>;
    const entry = map[key];
    if (!entry?.b64) return null;
    const bytes = decodeBase64ToBytes(entry.b64);
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: entry.mime || 'audio/wav' });
    memoryAudioCache.set(key, blob);
    return blob;
  } catch {
    return null;
  }
}

function storeCachedGeminiAudio(
  key: string,
  blob: Blob,
  base64WavOrAudio: string,
  mimeType: string,
): void {
  if (memoryAudioCache.size >= MAX_MEMORY_CACHE) {
    const oldestKey = memoryAudioCache.keys().next().value;
    if (oldestKey) memoryAudioCache.delete(oldestKey);
  }
  memoryAudioCache.set(key, blob);

  if (base64WavOrAudio.length > MAX_SESSION_ITEM_BYTES) return;
  try {
    const raw = window.sessionStorage.getItem(SESSION_CACHE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, { b64: string; mime: string }>) : {};
    const keys = Object.keys(map);
    if (keys.length >= MAX_SESSION_ITEMS) {
      delete map[keys[0]];
    }
    map[key] = { b64: base64WavOrAudio, mime: mimeType };
    window.sessionStorage.setItem(SESSION_CACHE_KEY, JSON.stringify(map));
  } catch {
    // Ignore sessionStorage quota limits
  }
}

export function decodeBase64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

export function encodeBytesToBase64(bytes: Uint8Array): string {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

/**
 * Wraps headerless 16-bit mono linear PCM bytes into a playable RIFF/WAV byte buffer.
 */
export function pcm16ToWavBytes(pcmBytes: Uint8Array, sampleRate = 24000): Uint8Array {
  const header = new ArrayBuffer(44);
  const view = new DataView(header);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) {
      view.setUint8(offset + i, s.charCodeAt(i));
    }
  };

  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + pcmBytes.byteLength, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM subchunk size
  view.setUint16(20, 1, true); // AudioFormat = 1 (PCM)
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeStr(36, 'data');
  view.setUint32(40, pcmBytes.byteLength, true);

  const out = new Uint8Array(44 + pcmBytes.byteLength);
  out.set(new Uint8Array(header), 0);
  out.set(pcmBytes, 44);
  return out;
}

export async function fetchGeminiVoices(apiKey: string): Promise<{
  voices: GeminiVoiceOption[];
  fromApi: boolean;
  error?: string;
}> {
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    return { voices: FALLBACK_GEMINI_VOICES, fromApi: false };
  }

  try {
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/voices', {
      method: 'GET',
      headers: {
        'x-goog-api-key': trimmedKey,
      },
    });

    if (!res.ok) {
      return {
        voices: FALLBACK_GEMINI_VOICES,
        fromApi: false,
        error:
          res.status === 401 || res.status === 403
            ? 'API key was rejected when listing voices.'
            : `Voice listing returned HTTP ${res.status}; using curated prebuilt list.`,
      };
    }

    const data = (await res.json()) as {
      voices?: Array<{ name?: string; id?: string; displayName?: string; description?: string }>;
    };

    const parsed: GeminiVoiceOption[] = [];
    const seen = new Set<string>();

    for (const v of data.voices ?? []) {
      const rawName = (v.id || v.displayName || v.name || '').replace(/^voices\//, '').trim();
      if (!rawName || seen.has(rawName)) continue;
      seen.add(rawName);
      parsed.push({
        name: rawName,
        label: v.displayName?.trim() || rawName,
        description: v.description?.trim(),
      });
    }

    if (parsed.length === 0) {
      return { voices: FALLBACK_GEMINI_VOICES, fromApi: false };
    }

    // Ensure curated classics remain selectable alongside API response
    for (const fb of FALLBACK_GEMINI_VOICES) {
      if (!seen.has(fb.name)) {
        seen.add(fb.name);
        parsed.push(fb);
      }
    }

    return { voices: parsed, fromApi: true };
  } catch {
    return {
      voices: FALLBACK_GEMINI_VOICES,
      fromApi: false,
      error: 'Could not reach Gemini voices endpoint; using curated prebuilt list.',
    };
  }
}

export async function synthesizeGeminiSpeech(
  text: string,
  options: {
    apiKey: string;
    model: GeminiTtsModel;
    voiceName: string;
  },
): Promise<Blob> {
  const trimmed = text.trim();
  const voiceName = options.voiceName.trim() || 'Puck';
  const cacheKey = buildCacheKey(options.model, voiceName, trimmed);

  const cached = getCachedGeminiAudio(options.model, voiceName, trimmed);
  if (cached) {
    return cached;
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(options.model)}:generateContent`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': options.apiKey.trim(),
    },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: trimmed,
              speechMetadata: {
                style: 'natural, clear',
              },
            },
          ],
        },
      ],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName,
            },
          },
        },
      },
    }),
  });

  if (!res.ok) {
    if (res.status === 429) {
      throw new Error('Gemini TTS quota limit reached (429)');
    }
    if (res.status === 401 || res.status === 403) {
      throw new Error('Gemini API key was rejected');
    }
    throw new Error(`Gemini TTS request failed (${res.status})`);
  }

  const json = (await res.json()) as {
    candidates?: Array<{
      content?: {
        parts?: Array<{
          inlineData?: { data?: string; mimeType?: string };
        }>;
      };
    }>;
  };

  const parts = json.candidates?.[0]?.content?.parts ?? [];
  const audioPart = parts.find((p) => Boolean(p.inlineData?.data));
  const b64Data = audioPart?.inlineData?.data;
  const rawMime = (audioPart?.inlineData?.mimeType ?? 'audio/L16;rate=24000').toLowerCase();

  if (!b64Data) {
    throw new Error('Gemini response did not include audio data');
  }

  const rawBytes = decodeBase64ToBytes(b64Data);
  let finalBytes = rawBytes;
  let finalMime = rawMime.split(';')[0].trim() || 'audio/wav';

  // Wrap headerless PCM audio/l16 or audio/pcm in a WAV header for browser HTMLAudioElement
  if (rawMime.includes('l16') || rawMime.includes('pcm')) {
    const rateMatch = rawMime.match(/rate=(\d+)/i);
    const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
    finalBytes = pcm16ToWavBytes(rawBytes, sampleRate);
    finalMime = 'audio/wav';
  }

  const blob = new Blob([finalBytes.buffer as ArrayBuffer], { type: finalMime });
  const cacheB64 = finalMime === 'audio/wav' ? encodeBytesToBase64(finalBytes) : b64Data;
  storeCachedGeminiAudio(cacheKey, blob, cacheB64, finalMime);
  return blob;
}
