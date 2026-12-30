import type { SrsCardState } from '../types/appState';
import type { VocabItem } from '../types/content';
import type { CefrFilter } from './cefrStyle';
import { isCardDueReview, isTrickyCard } from './sm2';

export type DeckFilter =
  | 'all'
  | 'due'
  | 'practice_ahead'
  | 'starred'
  | 'tricky'
  | 'noun'
  | 'verb'
  | 'adjective'
  | 'compound'
  | 'phrase'
  | 'topic';

export type StudyMode = 'flip' | 'type';
export type StudyDirection = 'de-to-en' | 'en-to-de' | 'mixed';
export type SprintSize = 10 | 20 | 50 | 'all';

export function deterministicShuffle<T>(items: T[], seed: number): T[] {
  const result = [...items];
  // Mulberry32 deterministic PRNG seeded cleanly so card order doesn't jump mid-session
  let a = (seed >>> 0) || 1;
  const nextRand = () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export interface BuildQueueOptions {
  srs: Record<string, SrsCardState>;
  starredIds: string[];
  reviewedTodayIds: string[];
  deck: DeckFilter;
  cefrFilter: CefrFilter;
  nounCategory: string;
  topicFilter: string;
  shuffle: boolean;
  shuffleSeed: number;
  now?: Date;
}

export function buildFlashcardQueue(
  vocab: VocabItem[],
  opts: BuildQueueOptions,
): VocabItem[] {
  const now = opts.now ?? new Date();
  const reviewedSet = new Set(opts.reviewedTodayIds);
  const starredSet = new Set(opts.starredIds);

  const filtered = vocab.filter((item) => {
    if (opts.cefrFilter !== 'all' && item.cefr !== opts.cefrFilter) return false;

    if (opts.deck === 'starred') return starredSet.has(item.id);
    if (opts.deck === 'tricky') return isTrickyCard(opts.srs[item.id]);
    if (opts.deck === 'practice_ahead') {
      const card = opts.srs[item.id];
      return Boolean(card) && !isCardDueReview(card, now);
    }
    if (opts.deck === 'topic') {
      if (item.category !== 'topic') return false;
      if (opts.topicFilter !== 'All' && !item.tags.includes(opts.topicFilter)) return false;
      return true;
    }
    if (opts.deck === 'noun') {
      if (item.type !== 'noun') return false;
      if (opts.nounCategory !== 'All' && item.category !== opts.nounCategory) return false;
      return true;
    }
    if (opts.deck !== 'all' && opts.deck !== 'due' && item.type !== opts.deck) {
      return false;
    }
    return true;
  });

  if (opts.deck === 'practice_ahead') {
    return [...filtered].sort(
      (a, b) =>
        Date.parse(opts.srs[a.id]?.dueAtUtc ?? '') - Date.parse(opts.srs[b.id]?.dueAtUtc ?? ''),
    );
  }

  // Exclude cards already reviewed today so navigating away and returning resumes cleanly
  const activePool = filtered.filter((item) => !reviewedSet.has(item.id));

  if (opts.deck === 'starred' || opts.deck === 'tricky') {
    const dueNow = activePool.filter((item) => isCardDueReview(opts.srs[item.id], now));
    const rest = activePool.filter((item) => !isCardDueReview(opts.srs[item.id], now));
    const pool = [...dueNow, ...(opts.shuffle ? deterministicShuffle(rest, opts.shuffleSeed) : rest)];
    // If all starred/tricky cards were reviewed today, fall back to showing all matching starred/tricky
    return pool.length > 0 ? pool : filtered;
  }

  // Partition: 1) Due Now (studied previously & due <= now), 2) Unseen (no SRS entry)
  // Future-scheduled cards stay out of standard queues unless user selects Practice Ahead.
  const dueNow = activePool
    .filter((item) => isCardDueReview(opts.srs[item.id], now))
    .sort(
      (a, b) =>
        Date.parse(opts.srs[a.id]?.dueAtUtc ?? '') - Date.parse(opts.srs[b.id]?.dueAtUtc ?? ''),
    );

  const unseen = activePool.filter((item) => !opts.srs[item.id]);
  const orderedUnseen = opts.shuffle ? deterministicShuffle(unseen, opts.shuffleSeed) : unseen;

  if (opts.deck === 'due') {
    return [...dueNow, ...orderedUnseen];
  }

  return [...dueNow, ...orderedUnseen];
}

export function normalizeFlashcardAnswer(raw: string): string {
  return raw
    .trim()
    .replace(/[.!?,;:]+$/g, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function resolveCardDirection(
  cardId: string,
  direction: StudyDirection,
): 'de-to-en' | 'en-to-de' {
  if (direction === 'de-to-en' || direction === 'en-to-de') return direction;
  let hash = 0;
  for (let i = 0; i < cardId.length; i++) {
    hash = (hash * 31 + cardId.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % 2 === 0 ? 'de-to-en' : 'en-to-de';
}

export interface TypedAnswerResult {
  isCorrect: boolean;
  expectedDisplay: string;
  note?: string;
}

export function evaluateTypedFlashcardAnswer(
  rawInput: string,
  card: VocabItem,
  resolvedDirection: 'de-to-en' | 'en-to-de',
): TypedAnswerResult {
  const userNorm = normalizeFlashcardAnswer(rawInput);

  if (resolvedDirection === 'de-to-en') {
    const expectedDisplay = card.english;
    const rawTargets = card.english
      .split(/[;/]/)
      .map((s) => normalizeFlashcardAnswer(s.replace(/\([^)]*\)/g, '')))
      .filter(Boolean);

    const exact =
      userNorm.length > 0 &&
      (userNorm === normalizeFlashcardAnswer(card.english) ||
        rawTargets.some((t) => t === userNorm || (t.startsWith('to ') && t.slice(3) === userNorm)));

    return {
      isCorrect: exact,
      expectedDisplay,
    };
  }

  // EN -> DE: preserve umlauts & ß strictly (case-insensitive)
  const expectedDisplay = card.article ? `${card.article} ${card.german}` : card.german;
  const wordNorm = normalizeFlashcardAnswer(card.german);
  const fullNorm = normalizeFlashcardAnswer(expectedDisplay);

  if (!userNorm) {
    return { isCorrect: false, expectedDisplay };
  }

  if (userNorm === fullNorm) {
    return { isCorrect: true, expectedDisplay };
  }

  if (card.article && userNorm === wordNorm) {
    return {
      isCorrect: true,
      expectedDisplay,
      note: `Correct word! Full form with article: ${expectedDisplay}`,
    };
  }

  return { isCorrect: false, expectedDisplay };
}

export function buildCardHint(
  card: VocabItem,
  resolvedDirection: 'de-to-en' | 'en-to-de',
): string {
  const target = resolvedDirection === 'de-to-en' ? card.english : card.german;
  const firstChar = target.trim().charAt(0);
  const len = target.trim().length;
  const articleInfo =
    resolvedDirection === 'en-to-de' && card.article ? ` · ${card.gender}` : '';
  return `${card.type}${articleInfo} · ${len} chars · starts with "${firstChar}..."`;
}
