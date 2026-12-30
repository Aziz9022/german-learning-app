import { describe, expect, it } from 'vitest';
import {
  createInitialSrsCard,
  formatIntervalPreview,
  isCardDue,
  isTrickyCard,
  reviewCardSm2,
} from './sm2';

describe('SM-2 spaced repetition scheduler', () => {
  const baseDate = new Date('2026-12-30T10:00:00.000Z');

  it('progresses intervals for good and easy ratings', () => {
    const first = reviewCardSm2(undefined, 'good', baseDate);
    expect(first).toMatchObject({ interval: 1, reps: 1, ease: 2.5, lapses: 0 });

    const second = reviewCardSm2(first, 'good', baseDate);
    expect(second).toMatchObject({ interval: 6, reps: 2, ease: 2.5 });

    const third = reviewCardSm2(second, 'easy', baseDate);
    expect(third.reps).toBe(3);
    expect(third.ease).toBe(2.6);
    expect(third.interval).toBeGreaterThan(15);
  });

  it('resets reps, schedules 10m delay, increments lapses, and flags Tricky cards after 3+ Again ratings', () => {
    const lowCard = {
      interval: 10,
      ease: 1.35,
      reps: 4,
      lapses: 2,
      dueAtUtc: baseDate.toISOString(),
    };
    const missed = reviewCardSm2(lowCard, 'again', baseDate);
    expect(missed.reps).toBe(0);
    expect(missed.interval).toBe(0);
    expect(missed.ease).toBe(1.3);
    expect(missed.lapses).toBe(3);
    expect(isTrickyCard(missed)).toBe(true);
    expect(missed.dueAtUtc).toBe(new Date(baseDate.getTime() + 10 * 60_000).toISOString());
  });

  it('checks due status accurately against timestamps', () => {
    expect(isCardDue(undefined, baseDate)).toBe(true);
    const future = createInitialSrsCard(new Date('2026-12-31T10:00:00.000Z'));
    expect(isCardDue(future, baseDate)).toBe(false);
    expect(isCardDue(future, new Date('2026-12-31T12:00:00.000Z'))).toBe(true);
  });

  it('formats interval previews cleanly', () => {
    expect(formatIntervalPreview(undefined, 'again', baseDate)).toBe('10m');
    expect(formatIntervalPreview(undefined, 'good', baseDate)).toBe('1d');
    expect(formatIntervalPreview(undefined, 'easy', baseDate)).toBe('4d');
  });
});
