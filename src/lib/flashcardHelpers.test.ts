import { describe, expect, it } from 'vitest';
import type { SrsCardState } from '../types/appState';
import type { VocabItem } from '../types/content';
import {
  buildFlashcardQueue,
  evaluateTypedFlashcardAnswer,
} from './flashcardHelpers';

const SAMPLE_CARDS: VocabItem[] = [
  {
    id: 'due-1',
    german: 'Apfel',
    article: 'der',
    gender: 'masculine',
    type: 'noun',
    cefr: 'A1',
    english: 'apple',
    exampleDe: 'Der Apfel ist rot.',
    exampleEn: 'The apple is red.',
    category: 'Things',
    tags: ['things'],
    source: 'notes2',
  },
  {
    id: 'future-1',
    german: 'Buch',
    article: 'das',
    gender: 'neuter',
    type: 'noun',
    cefr: 'A1',
    english: 'book',
    exampleDe: 'Das Buch liegt hier.',
    exampleEn: 'The book lies here.',
    category: 'Things',
    tags: ['things'],
    source: 'notes2',
  },
  {
    id: 'unseen-1',
    german: 'Straße',
    article: 'die',
    gender: 'feminine',
    type: 'noun',
    cefr: 'A1',
    english: 'street',
    exampleDe: 'Die Straße ist lang.',
    exampleEn: 'The street is long.',
    category: 'Places',
    tags: ['places'],
    source: 'notes2',
  },
  {
    id: 'tricky-1',
    german: 'Brücke',
    article: 'die',
    gender: 'feminine',
    type: 'noun',
    cefr: 'A2',
    english: 'bridge',
    exampleDe: 'Wir überqueren die Brücke.',
    exampleEn: 'We cross the bridge.',
    category: 'Places',
    tags: ['places'],
    source: 'notes2',
  },
];

describe('flashcardHelpers', () => {
  const now = new Date('2026-12-30T12:00:00.000Z');
  const srs: Record<string, SrsCardState> = {
    'due-1': {
      interval: 1,
      ease: 2.5,
      reps: 1,
      lapses: 0,
      dueAtUtc: '2026-12-30T10:00:00.000Z',
    },
    'future-1': {
      interval: 6,
      ease: 2.5,
      reps: 2,
      lapses: 0,
      dueAtUtc: '2027-01-05T10:00:00.000Z',
    },
    'tricky-1': {
      interval: 0,
      ease: 1.9,
      reps: 0,
      lapses: 3,
      dueAtUtc: '2026-12-30T11:50:00.000Z',
    },
  };

  it('orders Due Now before Unseen, excludes already-reviewed-today cards, and keeps future cards in Practice Ahead only', () => {
    const queue = buildFlashcardQueue(SAMPLE_CARDS, {
      srs,
      starredIds: [],
      reviewedTodayIds: ['due-1'],
      deck: 'all',
      cefrFilter: 'all',
      nounCategory: 'All',
      topicFilter: 'All',
      shuffle: false,
      shuffleSeed: 1,
      now,
    });

    // due-1 excluded because already reviewed today; future-1 excluded unless Practice Ahead
    expect(queue.map((c) => c.id)).toEqual(['tricky-1', 'unseen-1']);

    const ahead = buildFlashcardQueue(SAMPLE_CARDS, {
      srs,
      starredIds: [],
      reviewedTodayIds: ['due-1'],
      deck: 'practice_ahead',
      cefrFilter: 'all',
      nounCategory: 'All',
      topicFilter: 'All',
      shuffle: false,
      shuffleSeed: 1,
      now,
    });
    expect(ahead.map((c) => c.id)).toEqual(['future-1']);
  });

  it('filters Starred and Tricky Words decks accurately', () => {
    const tricky = buildFlashcardQueue(SAMPLE_CARDS, {
      srs,
      starredIds: ['unseen-1'],
      reviewedTodayIds: [],
      deck: 'tricky',
      cefrFilter: 'all',
      nounCategory: 'All',
      topicFilter: 'All',
      shuffle: false,
      shuffleSeed: 1,
      now,
    });
    expect(tricky.map((c) => c.id)).toEqual(['tricky-1']);

    const starred = buildFlashcardQueue(SAMPLE_CARDS, {
      srs,
      starredIds: ['unseen-1'],
      reviewedTodayIds: [],
      deck: 'starred',
      cefrFilter: 'all',
      nounCategory: 'All',
      topicFilter: 'All',
      shuffle: false,
      shuffleSeed: 1,
      now,
    });
    expect(starred.map((c) => c.id)).toEqual(['unseen-1']);
  });

  it('evaluates Type-the-Answer with German umlauts, ß, and noun articles', () => {
    const strasse = SAMPLE_CARDS[2];
    expect(evaluateTypedFlashcardAnswer('die Straße', strasse, 'en-to-de').isCorrect).toBe(true);
    expect(evaluateTypedFlashcardAnswer('Straße', strasse, 'en-to-de')).toMatchObject({
      isCorrect: true,
      note: 'Correct word! Full form with article: die Straße',
    });
    // Missing ß is marked incorrect so learner practices accurate spelling
    expect(evaluateTypedFlashcardAnswer('die Strasse', strasse, 'en-to-de').isCorrect).toBe(false);
    expect(evaluateTypedFlashcardAnswer('Street ', strasse, 'de-to-en').isCorrect).toBe(true);
  });
});
