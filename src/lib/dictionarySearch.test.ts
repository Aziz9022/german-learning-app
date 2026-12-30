import { describe, expect, it } from 'vitest';
import type { TopicSet, VocabItem } from '../types/content';
import {
  buildExternalDictionaryLinks,
  filterAndRankVocab,
  searchTopicSets,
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
  {
    id: 't1',
    german: 'Bidet',
    article: 'das',
    gender: 'neuter',
    type: 'noun',
    cefr: 'A1',
    english: 'bidet',
    exampleDe: 'das Bidet',
    exampleEn: 'bidet (House)',
    category: 'topic',
    tags: ['House', 'note6', 'topic'],
    source: 'note6/das Badezimmer 72 bathroom.md',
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

  it('filters by type, article gender, CEFR, and topic tag', () => {
    const nounsOnly = filterAndRankVocab(SAMPLE_VOCAB, {
      query: '',
      type: 'noun',
      article: 'das',
    });
    expect(nounsOnly.map((v) => v.german)).toEqual(['Haus', 'Bidet']);

    const verbsOnly = filterAndRankVocab(SAMPLE_VOCAB, {
      query: '',
      type: 'verb',
      article: 'all',
    });
    expect(verbsOnly.map((v) => v.german)).toEqual(['laufen']);

    const topicOnly = filterAndRankVocab(SAMPLE_VOCAB, {
      query: '',
      type: 'topic',
      article: 'all',
      topic: 'House',
    });
    expect(topicOnly.map((v) => v.german)).toEqual(['Bidet']);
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

  it('searches structured TopicSet entries by topic name or title', () => {
    const topics: TopicSet[] = [
      {
        id: 'topic-house-haus',
        topic: 'House',
        titleDe: 'das Haus',
        titleEn: 'house',
        article: 'das',
        cefr: 'A1',
        subtopics: ['der Eingang'],
        vocabIds: ['t1'],
      },
      {
        id: 'topic-food-obst',
        topic: 'Food',
        titleDe: 'das Obst',
        titleEn: 'fruit',
        article: 'das',
        cefr: 'A1',
        subtopics: [],
        vocabIds: [],
      },
    ];

    const hits = searchTopicSets(topics, 'haus');
    expect(hits).toHaveLength(1);
    expect(hits[0].id).toBe('topic-house-haus');

    const byTopic = searchTopicSets(topics, '', 'Food');
    expect(byTopic).toHaveLength(1);
    expect(byTopic[0].topic).toBe('Food');
  });
});
