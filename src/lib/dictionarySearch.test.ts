import { describe, expect, it } from 'vitest';
import type { LessonSummary, VocabItem } from '../types/content';
import {
  buildExternalDictionaryLinks,
  filterAndRankVocab,
  searchNote6Topics,
} from './dictionarySearch';

const SAMPLE_VOCAB: VocabItem[] = [
  {
    id: 'n1',
    german: 'Haus',
    article: 'das',
    gender: 'neuter',
    type: 'noun',
    cefr: 'A1',
    english: 'house',
    exampleDe: 'Das Haus ist groß.',
    exampleEn: 'The house is big.',
    category: 'Things',
    tags: ['things'],
    source: 'notes2/NOUNS/THINGS.md',
  },
  {
    id: 'n2',
    german: 'Haustür',
    article: 'die',
    gender: 'feminine',
    type: 'compound',
    cefr: 'A2',
    english: 'house door',
    exampleDe: 'Ich öffnete die Haustür.',
    exampleEn: 'I opened the house door.',
    category: 'Compound Words',
    tags: ['compound'],
    source: 'notes2/COMPOUND WORDS/COMPOUND WORDS.md',
  },
  {
    id: 'v1',
    german: 'laufen',
    article: null,
    gender: 'unknown',
    type: 'verb',
    cefr: 'A1',
    english: 'to run',
    exampleDe: 'Wir laufen im Park.',
    exampleEn: 'We run in the park.',
    category: 'Verbs',
    tags: ['verbs'],
    source: 'notes2/VERBS/VERBS.md',
  },
];

describe('dictionarySearch', () => {
  it('ranks exact matches before prefix and substring matches', () => {
    const res = filterAndRankVocab(SAMPLE_VOCAB, {
      query: 'haus',
      type: 'all',
      article: 'all',
    });
    expect(res.map((r) => r.german)).toEqual(['Haus', 'Haustür']);
  });

  it('filters by type and article gender', () => {
    const nounsOnly = filterAndRankVocab(SAMPLE_VOCAB, {
      query: '',
      type: 'noun',
      article: 'das',
    });
    expect(nounsOnly).toHaveLength(1);
    expect(nounsOnly[0].german).toBe('Haus');

    const verbsOnly = filterAndRankVocab(SAMPLE_VOCAB, {
      query: '',
      type: 'verb',
      article: 'all',
    });
    expect(verbsOnly.map((v) => v.german)).toEqual(['laufen']);

    const a2Only = filterAndRankVocab(SAMPLE_VOCAB, {
      query: '',
      type: 'all',
      article: 'all',
      cefr: 'A2',
    });
    expect(a2Only.map((v) => v.german)).toEqual(['Haustür']);
  });

  it('builds safe URL-encoded external lookup links', () => {
    const links = buildExternalDictionaryLinks('Straße');
    expect(links).toHaveLength(4);
    expect(links[0].url).toContain('Stra%C3%9Fe');
    expect(links.map((l) => l.label)).toEqual([
      'Wiktionary',
      'DWDS',
      'Linguee',
      'Google Translate',
    ]);
  });

  it('searches note6 visual topic titles', () => {
    const lessons: LessonSummary[] = [
      {
        id: 'note6-das-haus',
        collection: 'note6',
        section: 'General',
        title: 'das Haus | house 58',
        order: 1000,
        cefr: 'A1',
        summary: 'das Dach roof',
        tags: ['note6'],
        contentPath: 'data/lessons/note6-das-haus.json',
        imageCount: 0,
        sourcePath: 'note6/das Haus - house 58.md',
      },
      {
        id: 'notes1-ch1',
        collection: 'notes1',
        section: 'General',
        title: 'CHAPTER 1',
        order: 1,
        cefr: 'A1',
        summary: 'German and English',
        tags: ['notes1'],
        contentPath: 'data/lessons/notes1-ch1.json',
        imageCount: 0,
        sourcePath: 'notes1/CHAPTER 1.md',
      },
    ];

    const topics = searchNote6Topics(lessons, 'haus');
    expect(topics).toHaveLength(1);
    expect(topics[0].id).toBe('note6-das-haus');
  });
});
