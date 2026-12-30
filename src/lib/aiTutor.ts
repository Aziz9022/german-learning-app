import type { GeminiChatModel, GeminiLiveModel } from '../types/appState';
import type { BotScenario, CefrLevel, KeyPhraseItem, VocabItem } from '../types/content';
import { decodeBase64ToBytes, encodeBytesToBase64 } from './geminiTts';

export const GEMINI_CHAT_MODELS: Array<{ id: GeminiChatModel; label: string }> = [
  { id: 'gemini-3.5-flash-lite', label: 'gemini-3.5-flash-lite (Default · Fast & High Quota)' },
  { id: 'gemini-3.8-flash', label: 'gemini-3.8-flash (Higher Reasoning)' },
];

export const GEMINI_LIVE_MODELS: Array<{ id: GeminiLiveModel; label: string }> = [
  { id: 'gemini-live-1', label: 'gemini-live-1 (Default · Stable GA)' },
  { id: 'gemini-4-live', label: 'gemini-4-live (Compatible Live Model)' },
];

export interface AiTutorMessage {
  id: string;
  sender: 'user' | 'tutor';
  textDe: string;
  textEn?: string;
  coachTip?: string;
  newVocab?: KeyPhraseItem[];
}

export interface BuildSystemPromptOptions {
  scenario: BotScenario | null;
  level: CefrLevel;
  includeUserVocab?: boolean;
  userFocusVocab?: VocabItem[];
  isLiveVoice?: boolean;
}

export function buildTutorSystemPrompt(opts: BuildSystemPromptOptions): string {
  const effectiveLevel = opts.scenario?.level ?? opts.level;
  const scenarioKeyPhrases = opts.scenario
    ? opts.scenario.steps
        .flatMap((s) => s.keyPhrases ?? [])
        .map((kp) => `${kp.phraseDe} (${kp.meaningEn})`)
    : [];
  const uniqueScenarioPhrases = [...new Set(scenarioKeyPhrases)].slice(0, 12);

  const lines: string[] = [
    `You are a friendly, encouraging German language tutor speaking naturally in German at CEFR level ${effectiveLevel}.`,
  ];

  if (opts.scenario) {
    lines.push(
      `Role-play scenario: "${opts.scenario.title}" (Domain: ${opts.scenario.domain}, Level: ${opts.scenario.level}).`,
      `Context: ${opts.scenario.description}`,
    );
    if (uniqueScenarioPhrases.length > 0) {
      lines.push(
        `Weave in and encourage these target key phrases naturally: ${uniqueScenarioPhrases.join('; ')}.`,
      );
    }
  } else {
    lines.push(
      `Mode: Free Conversation practice at CEFR ${effectiveLevel}. Pick an engaging everyday or real-world topic suited to ${effectiveLevel} and keep the dialogue flowing.`,
    );
  }

  if (opts.includeUserVocab && opts.userFocusVocab && opts.userFocusVocab.length > 0) {
    const vocabList = opts.userFocusVocab
      .slice(0, 8)
      .map((v) => `${v.article ? `${v.article} ` : ''}${v.german} (${v.english})`)
      .join(', ');
    lines.push(
      `Personal review target: try to naturally include 1–2 of the learner's starred/tricky flashcards when appropriate: ${vocabList}.`,
    );
  }

  if (opts.isLiveVoice) {
    lines.push(
      `Speak concisely (1–3 short German sentences per turn) and end with a natural follow-up question so the learner keeps speaking. If the learner makes a clear gender/grammar mistake, model the correct form gently in German and briefly explain in 1 short sentence.`,
    );
  } else {
    lines.push(
      `Always respond in natural German (1–3 sentences + a follow-up question) appropriate for CEFR ${effectiveLevel}.`,
      `In "replyEn", provide an accurate English translation of "replyDe".`,
      `If the learner made a noticeable grammar, case, or article mistake in their last German message, put a brief, kind explanation in "coachTip" (otherwise leave "coachTip" empty "").`,
      `In "newVocab", include 1–3 useful German words/phrases from your reply with English glosses.`,
    );
  }

  return lines.join('\n');
}

export interface AiTurnResponse {
  replyDe: string;
  replyEn: string;
  coachTip?: string;
  newVocab?: KeyPhraseItem[];
}

export async function sendAiTutorTurn(options: {
  apiKey: string;
  model: GeminiChatModel;
  systemPrompt: string;
  history: AiTutorMessage[];
  userText: string;
}): Promise<AiTurnResponse> {
  const apiKey = options.apiKey.trim();
  if (!apiKey) {
    throw new Error('Gemini API key not set');
  }

  const contents = [
    ...options.history.slice(-12).map((msg) => ({
      role: msg.sender === 'user' ? 'user' : 'model',
      parts: [{ text: msg.textDe }],
    })),
    {
      role: 'user',
      parts: [{ text: options.userText.trim() }],
    },
  ];

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(options.model)}:generateContent`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: options.systemPrompt }],
      },
      contents,
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            replyDe: { type: 'STRING' },
            replyEn: { type: 'STRING' },
            coachTip: { type: 'STRING' },
            newVocab: {
              type: 'ARRAY',
              items: {
                type: 'OBJECT',
                properties: {
                  phraseDe: { type: 'STRING' },
                  meaningEn: { type: 'STRING' },
                },
                required: ['phraseDe', 'meaningEn'],
              },
            },
          },
          required: ['replyDe', 'replyEn'],
        },
      },
    }),
  });

  if (!res.ok) {
    if (res.status === 429) throw new Error('Gemini API quota limit reached (429)');
    if (res.status === 401 || res.status === 403) throw new Error('Gemini API key rejected');
    throw new Error(`Gemini Tutor error (${res.status})`);
  }

  const json = (await res.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  if (!rawText) {
    throw new Error('Empty response from Gemini Tutor');
  }

  try {
    const parsed = JSON.parse(rawText) as Partial<AiTurnResponse>;
    if (!parsed.replyDe) {
      throw new Error('Missing replyDe');
    }
    return {
      replyDe: parsed.replyDe.trim(),
      replyEn: (parsed.replyEn ?? '').trim(),
      coachTip: parsed.coachTip?.trim() || undefined,
      newVocab: Array.isArray(parsed.newVocab)
        ? parsed.newVocab.filter((v) => v && v.phraseDe && v.meaningEn)
        : [],
    };
  } catch {
    return {
      replyDe: rawText.trim(),
      replyEn: '',
    };
  }
}

export async function summarizeAiTutorVocab(options: {
  apiKey: string;
  model: GeminiChatModel;
  messages: AiTutorMessage[];
}): Promise<{ summaryEn: string; vocab: KeyPhraseItem[] }> {
  // Deterministic local fallback extraction if offline or key missing
  const fallbackVocab: KeyPhraseItem[] = [];
  const seen = new Set<string>();
  for (const m of options.messages) {
    for (const kp of m.newVocab ?? []) {
      if (!seen.has(kp.phraseDe.toLowerCase())) {
        seen.add(kp.phraseDe.toLowerCase());
        fallbackVocab.push(kp);
      }
    }
  }

  const apiKey = options.apiKey.trim();
  if (!apiKey || options.messages.length === 0) {
    return {
      summaryEn: `Collected ${fallbackVocab.length} phrases from this practice session.`,
      vocab: fallbackVocab,
    };
  }

  const transcript = options.messages
    .map((m) => `${m.sender === 'user' ? 'Learner' : 'Tutor'}: ${m.textDe}`)
    .join('\n');

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(options.model)}:generateContent`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Summarize what the learner practiced in 1-2 short English sentences, and extract 5-8 key German words/phrases (with articles for nouns and concise English glosses) from this German conversation:\n\n${transcript}`,
              },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              summaryEn: { type: 'STRING' },
              vocab: {
                type: 'ARRAY',
                items: {
                  type: 'OBJECT',
                  properties: {
                    phraseDe: { type: 'STRING' },
                    meaningEn: { type: 'STRING' },
                  },
                  required: ['phraseDe', 'meaningEn'],
                },
              },
            },
            required: ['summaryEn', 'vocab'],
          },
        },
      }),
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    const parsed = JSON.parse(rawText) as { summaryEn?: string; vocab?: KeyPhraseItem[] };
    const merged: KeyPhraseItem[] = [];
    const seenMerged = new Set<string>();

    for (const kp of [...(parsed.vocab ?? []), ...fallbackVocab]) {
      if (kp?.phraseDe && kp?.meaningEn && !seenMerged.has(kp.phraseDe.toLowerCase())) {
        seenMerged.add(kp.phraseDe.toLowerCase());
        merged.push(kp);
      }
    }

    return {
      summaryEn:
        parsed.summaryEn?.trim() ||
        `Extracted ${merged.length} useful German phrases from this session.`,
      vocab: merged,
    };
  } catch {
    return {
      summaryEn: `Saved ${fallbackVocab.length} phrases introduced during the session.`,
      vocab: fallbackVocab,
    };
  }
}

// ======================== PCM AUDIO HELPERS ========================

/**
 * Downsamples browser microphone Float32 samples (typically 44.1kHz or 48kHz)
 * to 16 kHz signed 16-bit little-endian PCM expected by Gemini Live API.
 */
export function downsampleFloat32ToInt16Pcm(
  input: Float32Array,
  inputSampleRate: number,
  outputSampleRate = 16000,
): Int16Array {
  if (input.length === 0) return new Int16Array(0);
  if (inputSampleRate <= outputSampleRate) {
    const out = new Int16Array(input.length);
    for (let i = 0; i < input.length; i++) {
      const clamped = Math.max(-1, Math.min(1, input[i]));
      out[i] = clamped < 0 ? Math.round(clamped * 32768) : Math.round(clamped * 32767);
    }
    return out;
  }

  const ratio = inputSampleRate / outputSampleRate;
  const newLength = Math.max(1, Math.round(input.length / ratio));
  const result = new Int16Array(newLength);

  for (let i = 0; i < newLength; i++) {
    const pos = i * ratio;
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const s0 = input[idx] ?? 0;
    const s1 = input[Math.min(input.length - 1, idx + 1)] ?? s0;
    const sample = s0 + (s1 - s0) * frac;
    const clamped = Math.max(-1, Math.min(1, sample));
    result[i] = clamped < 0 ? Math.round(clamped * 32768) : Math.round(clamped * 32767);
  }
  return result;
}

export function chunkPcmBuffer(samples: Int16Array, chunkSize = 2048): Int16Array[] {
  if (samples.length === 0) return [];
  const size = Math.max(1, chunkSize);
  const chunks: Int16Array[] = [];
  for (let i = 0; i < samples.length; i += size) {
    chunks.push(samples.subarray(i, i + size));
  }
  return chunks;
}

export function int16ToBase64Pcm(samples: Int16Array): string {
  const bytes = new Uint8Array(samples.buffer, samples.byteOffset, samples.byteLength);
  return encodeBytesToBase64(bytes);
}

export function base64PcmToFloat32(b64: string): Float32Array {
  const bytes = decodeBase64ToBytes(b64);
  const sampleCount = Math.floor(bytes.byteLength / 2);
  const view = new DataView(bytes.buffer, bytes.byteOffset, sampleCount * 2);
  const out = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    const int16 = view.getInt16(i * 2, true);
    out[i] = int16 / 32768;
  }
  return out;
}
