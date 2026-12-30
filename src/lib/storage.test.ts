import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  clearGeminiApiKey,
  createDefaultState,
  GEMINI_API_KEY_STORAGE_KEY,
  loadAppState,
  loadGeminiApiKey,
  saveAppState,
  saveGeminiApiKey,
  serializeBackup,
  STORAGE_KEY,
  updateStreakStats,
  validateBackupPayload,
} from './storage';

describe('storage & backup validation', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it('returns default state when localStorage is empty or corrupted', () => {
    expect(loadAppState()).toEqual(createDefaultState());
    window.localStorage.setItem(STORAGE_KEY, '{broken json');
    expect(loadAppState()).toEqual(createDefaultState());
  });

  it('saves and reloads state roundtrip via localStorage', () => {
    const state = createDefaultState();
    state.settings.theme = 'slate';
    state.settings.ttsRate = 1.25;
    state.completedLessons = ['notes1-chapter-1'];
    state.stats.streakDays = 4;
    state.stats.totalReviewed = 35;

    saveAppState(state);
    expect(loadAppState()).toEqual(state);
  });

  it('validates exported backups, migrates legacy light/dark themes, and rejects malformed payloads', () => {
    const valid = createDefaultState();
    valid.completedLessons = ['notes1-chapter-1'];
    const serialized = JSON.parse(serializeBackup(valid)) as unknown;

    const okResult = validateBackupPayload(serialized);
    expect(okResult.ok).toBe(true);

    const legacyDark = validateBackupPayload({
      ...valid,
      settings: { ...valid.settings, theme: 'dark' },
    });
    expect(legacyDark.ok).toBe(true);
    if (legacyDark.ok) {
      expect(legacyDark.data.settings.theme).toBe('slate');
    }

    const legacyLight = validateBackupPayload({
      ...valid,
      settings: { ...valid.settings, theme: 'light' },
    });
    expect(legacyLight.ok).toBe(true);
    if (legacyLight.ok) {
      expect(legacyLight.data.settings.theme).toBe('paper');
    }

    const forestTheme = validateBackupPayload({
      ...valid,
      settings: { ...valid.settings, theme: 'forest' },
    });
    expect(forestTheme.ok).toBe(true);

    expect(validateBackupPayload(null).ok).toBe(false);
    expect(validateBackupPayload({ version: 2 }).ok).toBe(false);
    expect(
      validateBackupPayload({
        ...valid,
        settings: { ...valid.settings, ttsRate: 99 },
      }).ok,
    ).toBe(false);
    expect(
      validateBackupPayload({
        ...valid,
        srs: { bad: { interval: -1 } },
      }).ok,
    ).toBe(false);
  });

  it('updates daily streak accurately across consecutive and missed days', () => {
    const day1 = new Date('2026-12-28T10:00:00.000Z');
    const day2 = new Date('2026-12-29T10:00:00.000Z');
    const day4 = new Date('2026-12-31T10:00:00.000Z');

    let stats = createDefaultState().stats;
    stats = updateStreakStats(stats, day1);
    expect(stats.streakDays).toBe(1);

    // Same day does not increment
    stats = updateStreakStats(stats, day1);
    expect(stats.streakDays).toBe(1);

    // Next consecutive day increments
    stats = updateStreakStats(stats, day2);
    expect(stats.streakDays).toBe(2);

    // Gap resets to 1
    stats = updateStreakStats(stats, day4);
    expect(stats.streakDays).toBe(1);
  });

  it('stores BYOK Gemini API key separately and excludes it from JSON backup exports', () => {
    saveGeminiApiKey('AIza-test-secret-123');
    expect(loadGeminiApiKey()).toBe('AIza-test-secret-123');
    expect(window.localStorage.getItem(GEMINI_API_KEY_STORAGE_KEY)).toBe('AIza-test-secret-123');

    const state = createDefaultState();
    state.settings.voiceEngine = 'gemini';
    const exportedJson = serializeBackup(state);
    expect(exportedJson).not.toContain('AIza-test-secret-123');
    expect(exportedJson).not.toContain('geminiApiKey');

    clearGeminiApiKey();
    expect(loadGeminiApiKey()).toBe('');
  });
});
