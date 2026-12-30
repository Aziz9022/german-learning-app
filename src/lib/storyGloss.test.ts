import { describe, expect, it } from 'vitest';
import type { VocabItem } from '../types/content';
import {
  buildVocabGlossIndex,
  resolveWordGloss,
  tokenizeSentenceForInterlinear,
} from './storyGloss';

const SAMPLE_VOCAB: VocabItem[] = [
  {
    id: 'v-baeckerei',
    german: 'Bäckerei',
    article: 'die',
    gender: 'feminine',
    type: 'noun',
    cefr: 'A1',
    english: 'bakery',
    exampleDe: 'Ich gehe in die Bäckerei.',
    exampleEn: 'I go to the bakery.',
    category: 'Places',
    tags: [],
    source: 'notes2',
  },
  {
    id: 'v-bezahlen',
    german: 'bezahlen',
    article: null,
    gender: 'unknown',
    type: 'verb',
    cefr: 'A1',
    english: 'to pay',
    exampleDe: 'Er bezahlt mit Karte.',
    exampleEn: 'He pays by card.',
    category: 'Verbs',
    tags: [],
    source: 'notes2',
  },
];

describe('storyGloss tokenizer & offline vocab fallback', () => {
  it('keeps punctuation attached to German display words while extracting clean lookup tokens', () => {
    const tokens = tokenizeSentenceForInterlinear('„Guten Morgen, Frau Meier!“ — danke.');
    expect(tokens.map((t) => t.displayText)).toEqual([
      '„Guten',
      'Morgen,',
      'Frau',
      'Meier!“',
      '—',
      'danke.',
    ]);
    expect(tokens[0].cleanWord).toBe('Guten');
    expect(tokens[1].cleanWord).toBe('Morgen');
    expect(tokens[3].cleanWord).toBe('Meier');
    expect(tokens[4].hasLetters).toBe(false);
    expect(tokens[5].cleanWord).toBe('danke');
  });

  it('resolves glosses from story overrides, vocab.json exact/inflected forms, and function words', () => {
    const index = buildVocabGlossIndex(SAMPLE_VOCAB);

    // 1. Story override takes precedence while still linking vocabMatch
    const storyHit = resolveWordGloss('Bäckerei', { bäckerei: 'corner bakery' }, index);
    expect(storyHit.gloss).toBe('corner bakery');
    expect(storyHit.vocabMatch?.id).toBe('v-baeckerei');
    expect(storyHit.vocabMatch?.article).toBe('die');

    // 2. Offline vocab.json stem/inflection match (bezahlt -> bezahlen)
    const inflected = resolveWordGloss('bezahlt', undefined, index);
    expect(inflected.gloss).toBe('to pay');
    expect(inflected.vocabMatch?.id).toBe('v-bezahlen');

    // 3. Core German closed-class word fallback
    const func = resolveWordGloss('trotzdem', undefined, index);
    expect(func.gloss).toBe('nevertheless');
    expect(func.vocabMatch).toBeNull();
  });
});
