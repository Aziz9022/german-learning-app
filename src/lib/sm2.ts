import type { SrsCardState } from '../types/appState';

export type SrsRating = 'again' | 'hard' | 'good' | 'easy';

const MINUTE_MS = 60_000;
const AGAIN_DELAY_MINUTES = 10;
const DAY_MS = 86_400_000;
const MIN_EASE = 1.3;
const DEFAULT_EASE = 2.5;
export const TRICKY_LAPSE_THRESHOLD = 3;

export function createInitialSrsCard(now = new Date()): SrsCardState {
  return {
    interval: 0,
    ease: DEFAULT_EASE,
    reps: 0,
    lapses: 0,
    dueAtUtc: now.toISOString(),
  };
}

export function reviewCardSm2(
  prev: SrsCardState | undefined,
  rating: SrsRating,
  now = new Date(),
): SrsCardState {
  const base = prev ?? createInitialSrsCard(now);
  const prevLapses = base.lapses ?? 0;

  if (rating === 'again') {
    const nextEase = Math.max(MIN_EASE, Number((base.ease - 0.2).toFixed(2)));
    return {
      interval: 0,
      ease: nextEase,
      reps: 0,
      lapses: prevLapses + 1,
      lastReviewedAtUtc: now.toISOString(),
      dueAtUtc: new Date(now.getTime() + AGAIN_DELAY_MINUTES * MINUTE_MS).toISOString(),
    };
  }

  let nextInterval: number;
  let nextEase = base.ease;
  const nextReps = base.reps + 1;

  if (rating === 'hard') {
    nextEase = Math.max(MIN_EASE, Number((base.ease - 0.14).toFixed(2)));
    nextInterval =
      base.reps === 0 ? 1 : Math.max(1, Math.round(Math.max(1, base.interval) * 1.2));
  } else if (rating === 'good') {
    if (base.reps === 0) {
      nextInterval = 1;
    } else if (base.reps === 1) {
      nextInterval = 6;
    } else {
      nextInterval = Math.max(1, Math.round(base.interval * base.ease));
    }
  } else {
    nextEase = Number((base.ease + 0.1).toFixed(2));
    if (base.reps === 0) {
      nextInterval = 4;
    } else if (base.reps === 1) {
      nextInterval = 8;
    } else {
      nextInterval = Math.max(2, Math.round(base.interval * nextEase * 1.3));
    }
  }

  const dueMs = now.getTime() + nextInterval * DAY_MS;
  return {
    interval: nextInterval,
    ease: nextEase,
    reps: nextReps,
    lapses: prevLapses,
    lastReviewedAtUtc: now.toISOString(),
    dueAtUtc: new Date(dueMs).toISOString(),
  };
}

export function isCardDue(card: SrsCardState | undefined, now = new Date()): boolean {
  if (!card) return true;
  const dueMs = Date.parse(card.dueAtUtc);
  if (Number.isNaN(dueMs)) return true;
  return dueMs <= now.getTime();
}

export function isCardDueReview(card: SrsCardState | undefined, now = new Date()): boolean {
  if (!card) return false;
  return isCardDue(card, now);
}

export function isTrickyCard(card: SrsCardState | undefined): boolean {
  return (card?.lapses ?? 0) >= TRICKY_LAPSE_THRESHOLD;
}

export function formatIntervalPreview(
  prev: SrsCardState | undefined,
  rating: SrsRating,
  now = new Date(),
): string {
  if (rating === 'again') return `${AGAIN_DELAY_MINUTES}m`;
  const next = reviewCardSm2(prev, rating, now);
  if (next.interval <= 1) return '1d';
  return `${next.interval}d`;
}
