import { afterEach, describe, expect, it, vi } from 'vitest';
import type { BotScenario, VocabItem } from '../types/content';
import {
  base64PcmToFloat32,
  buildTutorSystemPrompt,
  chunkPcmBuffer,
  downsampleFloat32ToInt16Pcm,
  int16ToBase64Pcm,
  sendAiTutorTurn,
} from './aiTutor';

const SAMPLE_SCENARIO: BotScenario = {
  id: 'tech-standup',
  title: 'Daily Standup Meeting',
  level: 'B2',
  domain: 'Tech & Engineering',
  description: 'Share sprint progress and blockers.',
  sourceRef: 'scripts/data/botScenarios',
  steps: [
    {
      id: 's1',
      botTextDe: 'Wie ist der Status beim Deployment?',
      botTextEn: 'What is the deployment status?',
      hints: ['Use "Wir haben den Fehler behoben."'],
      expectedPatterns: ['behoben'],
      quickReplies: ['Wir haben den Fehler behoben.'],
      keyPhrases: [{ phraseDe: 'den Fehler beheben', meaningEn: 'to fix the bug' }],
      nextStepId: null,
    },
  ],
};

const SAMPLE_FOCUS_VOCAB: VocabItem[] = [
  {
    id: 'v-1',
    german: 'Entscheidung',
    article: 'die',
    gender: 'feminine',
    type: 'noun',
    cefr: 'B2',
    english: 'decision',
    exampleDe: 'Wir treffen eine Entscheidung.',
    exampleEn: 'We make a decision.',
    category: 'Nouns',
    tags: [],
    source: 'seed',
  },
];

describe('aiTutor helpers & PCM audio conversion', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('builds grounded system prompts from scenario, CEFR level, keyPhrases, and personal vocab', () => {
    const scenarioPrompt = buildTutorSystemPrompt({
      scenario: SAMPLE_SCENARIO,
      level: 'A1',
      includeUserVocab: true,
      userFocusVocab: SAMPLE_FOCUS_VOCAB,
      isLiveVoice: false,
    });

    expect(scenarioPrompt).toContain('CEFR level B2');
    expect(scenarioPrompt).toContain('Daily Standup Meeting');
    expect(scenarioPrompt).toContain('Tech & Engineering');
    expect(scenarioPrompt).toContain('den Fehler beheben (to fix the bug)');
    expect(scenarioPrompt).toContain('die Entscheidung (decision)');

    const freePrompt = buildTutorSystemPrompt({
      scenario: null,
      level: 'C1',
      includeUserVocab: false,
      isLiveVoice: true,
    });
    expect(freePrompt).toContain('Free Conversation practice at CEFR C1');
    expect(freePrompt).toContain('Speak concisely');
  });

  it('resamples Float32 mic audio to 16 kHz Int16 PCM, chunks frames, and roundtrips base64', () => {
    // 4800 samples at 48 kHz = 0.1s -> 1600 samples at 16 kHz
    const input = new Float32Array(4800);
    for (let i = 0; i < input.length; i++) {
      input[i] = Math.sin(i * 0.05) * 0.5;
    }

    const pcm = downsampleFloat32ToInt16Pcm(input, 48000, 16000);
    expect(pcm.length).toBe(1600);
    expect(pcm.some((s) => s !== 0)).toBe(true);

    const chunks = chunkPcmBuffer(pcm, 512);
    expect(chunks.length).toBe(4);
    expect(chunks[0].length).toBe(512);
    expect(chunks[3].length).toBe(1600 - 512 * 3);

    const b64 = int16ToBase64Pcm(pcm.subarray(0, 10));
    const decoded = base64PcmToFloat32(b64);
    expect(decoded.length).toBe(10);
    expect(Math.abs(decoded[3] - pcm[3] / 32768)).toBeLessThan(0.001);
  });

  it('requires BYOK key for sendAiTutorTurn and parses structured tutor JSON replies', async () => {
    await expect(
      sendAiTutorTurn({
        apiKey: '',
        model: 'gemini-3.5-flash-lite',
        systemPrompt: 'sys',
        history: [],
        userText: 'Hallo',
      }),
    ).rejects.toThrow(/key not set/i);

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    replyDe: 'Hallo! Wie läuft dein Tag?',
                    replyEn: 'Hello! How is your day going?',
                    coachTip: '',
                    newVocab: [{ phraseDe: 'laufen', meaningEn: 'to go / run' }],
                  }),
                },
              ],
            },
          },
        ],
      }),
    } as Response);

    const res = await sendAiTutorTurn({
      apiKey: 'AIza-test',
      model: 'gemini-3.5-flash-lite',
      systemPrompt: 'sys',
      history: [],
      userText: 'Hallo!',
    });

    expect(res.replyDe).toBe('Hallo! Wie läuft dein Tag?');
    expect(res.replyEn).toBe('Hello! How is your day going?');
    expect(res.newVocab).toHaveLength(1);
  });
});
