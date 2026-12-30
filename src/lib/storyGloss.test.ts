import { describe, expect, it } from 'vitest';
import type { VocabItem } from '../types/content';
import {
  buildVocabGlossIndex,
  compactInlineGloss,
  resolveWordGloss,
  tokenizeSentenceForInterlinear,
} from './storyGloss';

const COLLIDING_VOCAB: VocabItem[] = [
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
  {
    id: 'things-uhr',
    german: 'Uhr',
    article: 'die',
    gender: 'feminine',
    type: 'noun',
    cefr: 'A1',
    english: 'Watch',
    exampleDe: 'Die Uhr ist neu.',
    exampleEn: 'The watch is new.',
    targetWord: 'Uhr',
    category: 'Things',
    tags: [],
    source: 'notes2',
  },
  {
    id: 'verbs-angehen',
    german: 'Angehen',
    article: null,
    gender: 'unknown',
    type: 'verb',
    cefr: 'B1',
    english: 'To concern, to affect',
    exampleDe: 'Was geht mich das an?',
    exampleEn: 'How does that concern me?',
    targetWord: 'geht',
    category: 'Verbs',
    tags: [],
    source: 'notes2',
  },
  {
    id: 'adv-rek-zweifeln-an',
    german: 'zweifeln an (+ D)',
    article: null,
    gender: 'unknown',
    type: 'phrase',
    cefr: 'B2',
    english: 'to doubt',
    exampleDe: 'Ich zweifle an dem Plan.',
    exampleEn: 'I doubt the plan.',
    targetWord: 'an',
    category: 'Rektion',
    tags: [],
    source: 'seed',
  },
  {
    id: 'adv-rek-streben-nach',
    german: 'streben nach (+ D)',
    article: null,
    gender: 'unknown',
    type: 'phrase',
    cefr: 'C1',
    english: 'to strive for',
    exampleDe: 'Er strebt nach Erfolg.',
    exampleEn: 'He strives for success.',
    targetWord: 'nach',
    category: 'Rektion',
    tags: [],
    source: 'seed',
  },
  {
    id: 'adv-rek-auseinandersetzen',
    german: 'sich auseinandersetzen mit (+ D)',
    article: null,
    gender: 'unknown',
    type: 'phrase',
    cefr: 'C1',
    english: 'to engage critically with',
    exampleDe: 'Wir setzen uns mit dem Thema auseinander.',
    exampleEn: 'We engage critically with the topic.',
    targetWord: 'mit',
    category: 'Rektion',
    tags: [],
    source: 'seed',
  },
  {
    id: 'adjectives-fresh',
    german: 'Fresh',
    article: null,
    gender: 'unknown',
    type: 'adjective',
    cefr: 'A2',
    english: 'frisch',
    exampleDe: 'Das Brot ist frisch.',
    exampleEn: 'The bread is fresh.',
    targetWord: 'frisch',
    category: 'Adjectives',
    tags: [],
    source: 'notes2',
  },
  {
    id: 'phr-a2-um-ecke',
    german: 'gleich um die Ecke',
    article: null,
    gender: 'unknown',
    type: 'phrase',
    cefr: 'A2',
    english: 'right around the corner',
    exampleDe: 'Die Bank ist gleich um die Ecke.',
    exampleEn: 'The bank is right around the corner.',
    targetWord: 'Ecke',
    category: 'Phrases',
    tags: [],
    source: 'seed',
  },
];

describe('storyGloss tokenizer & accurate gloss resolution', () => {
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

  it('resolves an, mit, nach, geht, Uhr, frischem, sieben, Brot, bisschen, wieder, and Käsebrötchen accurately despite vocab collisions', () => {
    const index = buildVocabGlossIndex(COLLIDING_VOCAB);

    expect(resolveWordGloss('an', undefined, index).gloss).toBe('at / on');
    expect(resolveWordGloss('mit', undefined, index).gloss).toBe('with');
    expect(resolveWordGloss('nach', undefined, index).gloss).toBe('to / after');
    expect(resolveWordGloss('geht', undefined, index).gloss).toBe('goes / doing');
    expect(resolveWordGloss('Uhr', undefined, index).gloss).toBe("o'clock");
    expect(resolveWordGloss('frischem', undefined, index).gloss).toBe('fresh');
    expect(resolveWordGloss('sieben', undefined, index).gloss).toBe('seven');
    expect(resolveWordGloss('Brot', undefined, index).gloss).toBe('bread');
    expect(resolveWordGloss('bisschen', undefined, index).gloss).toBe('little bit');
    expect(resolveWordGloss('wieder', undefined, index).gloss).toBe('again');
    expect(resolveWordGloss('Käsebrötchen', undefined, index).gloss).toBe('cheese roll');
    expect(resolveWordGloss('Ecke', { ecke: 'corner' }, index).gloss).toBe('corner');

    // Story overrides still link vocabMatch when available
    const storyHit = resolveWordGloss('Bäckerei', { bäckerei: 'bakery' }, index);
    expect(storyHit.gloss).toBe('bakery');
    expect(storyHit.vocabMatch?.article).toBe('die');

    // Priority exact-match on conjugated verb
    expect(resolveWordGloss('bezahlt', undefined, index).gloss).toBe('pays');

    // Safe stem matching works for longer words (>4 chars)
    const inflected = resolveWordGloss('bezahlten', undefined, index);
    expect(inflected.gloss).toBe('to pay');
    expect(inflected.vocabMatch?.id).toBe('v-bezahlen');

    // Compact inline gloss caps multi-word meanings cleanly
    expect(compactInlineGloss('corner (left / right)')).toBe('corner');
    expect(compactInlineGloss('to go slowly forward')).toBe('to go');
  });
});
