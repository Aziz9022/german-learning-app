import type {
  AppBackupPayload,
  AppState,
  QuizHistoryEntry,
  SrsCardState,
  ThemeMode,
  UserSettings,
  UserStats,
} from '../types/appState';

export const STORAGE_KEY = 'de_app_v1';

export function createDefaultSettings(): UserSettings {
  return {
    theme: 'paper',
    voiceURI: '',
    ttsRate: 1.0,
    ttsPitch: 1.0,
    dailyGoal: 20,
  };
}

export function createDefaultState(): AppState {
  return {
    version: 1,
    settings: createDefaultSettings(),
    srs: {},
    completedLessons: [],
    bookmarks: [],
    stats: {
      streakDays: 0,
      lastActiveDate: null,
      totalReviewed: 0,
      quizHistory: [],
    },
  };
}

function normalizeThemeValue(rawTheme: unknown): ThemeMode | null {
  if (rawTheme === 'paper' || rawTheme === 'forest' || rawTheme === 'slate' || rawTheme === 'terracotta') {
    return rawTheme;
  }
  if (rawTheme === 'light') return 'paper';
  if (rawTheme === 'dark') return 'slate';
  return null;
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function isStringArray(val: unknown): val is string[] {
  return Array.isArray(val) && val.every((item) => typeof item === 'string');
}

function isValidSrsEntry(val: unknown): val is SrsCardState {
  if (!isPlainObject(val)) return false;
  return (
    typeof val.interval === 'number' &&
    Number.isFinite(val.interval) &&
    val.interval >= 0 &&
    typeof val.ease === 'number' &&
    Number.isFinite(val.ease) &&
    val.ease >= 1.0 &&
    typeof val.reps === 'number' &&
    Number.isFinite(val.reps) &&
    val.reps >= 0 &&
    typeof val.dueAtUtc === 'string' &&
    !Number.isNaN(Date.parse(val.dueAtUtc))
  );
}

function isValidQuizEntry(val: unknown): val is QuizHistoryEntry {
  if (!isPlainObject(val)) return false;
  const validMode = val.mode === 'article' || val.mode === 'cloze' || val.mode === 'mcq';
  return (
    typeof val.id === 'string' &&
    validMode &&
    typeof val.score === 'number' &&
    Number.isFinite(val.score) &&
    val.score >= 0 &&
    typeof val.total === 'number' &&
    Number.isFinite(val.total) &&
    val.total > 0 &&
    typeof val.completedAtUtc === 'string' &&
    !Number.isNaN(Date.parse(val.completedAtUtc))
  );
}

export function validateBackupPayload(
  raw: unknown,
): { ok: true; data: AppState } | { ok: false; error: string } {
  if (!isPlainObject(raw)) {
    return { ok: false, error: 'Backup file must contain a JSON object.' };
  }
  if (raw.version !== 1) {
    return { ok: false, error: 'Unsupported backup version. Expected version 1.' };
  }

  if (!isPlainObject(raw.settings)) {
    return { ok: false, error: 'Missing or invalid "settings" object.' };
  }
  const { theme, voiceURI, ttsRate, ttsPitch, dailyGoal } = raw.settings;
  const normalizedTheme = normalizeThemeValue(theme);
  if (!normalizedTheme) {
    return {
      ok: false,
      error: 'Invalid theme setting (expected paper, forest, slate, or terracotta).',
    };
  }
  if (typeof voiceURI !== 'string') {
    return { ok: false, error: 'Invalid "voiceURI" setting.' };
  }
  if (typeof ttsRate !== 'number' || !Number.isFinite(ttsRate) || ttsRate < 0.5 || ttsRate > 1.5) {
    return { ok: false, error: 'Invalid "ttsRate" (must be between 0.5 and 1.5).' };
  }
  if (typeof ttsPitch !== 'number' || !Number.isFinite(ttsPitch) || ttsPitch < 0.5 || ttsPitch > 2.0) {
    return { ok: false, error: 'Invalid "ttsPitch" (must be between 0.5 and 2.0).' };
  }
  const normalizedGoal =
    typeof dailyGoal === 'number' && Number.isFinite(dailyGoal) && dailyGoal >= 1
      ? Math.round(dailyGoal)
      : 20;

  if (!isPlainObject(raw.srs)) {
    return { ok: false, error: 'Missing or invalid "srs" map.' };
  }
  const validatedSrs: Record<string, SrsCardState> = {};
  for (const [k, v] of Object.entries(raw.srs)) {
    if (!isValidSrsEntry(v)) {
      return { ok: false, error: `Invalid SRS card entry for "${k}".` };
    }
    validatedSrs[k] = v;
  }

  if (!isStringArray(raw.completedLessons)) {
    return { ok: false, error: 'Invalid "completedLessons" list.' };
  }
  if (!isStringArray(raw.bookmarks)) {
    return { ok: false, error: 'Invalid "bookmarks" list.' };
  }

  if (!isPlainObject(raw.stats)) {
    return { ok: false, error: 'Missing or invalid "stats" object.' };
  }
  const { streakDays, lastActiveDate, totalReviewed, quizHistory } = raw.stats;
  if (typeof streakDays !== 'number' || !Number.isFinite(streakDays) || streakDays < 0) {
    return { ok: false, error: 'Invalid "stats.streakDays" value.' };
  }
  if (lastActiveDate !== null && typeof lastActiveDate !== 'string') {
    return { ok: false, error: 'Invalid "stats.lastActiveDate" value.' };
  }
  if (typeof totalReviewed !== 'number' || !Number.isFinite(totalReviewed) || totalReviewed < 0) {
    return { ok: false, error: 'Invalid "stats.totalReviewed" value.' };
  }
  if (!Array.isArray(quizHistory) || !quizHistory.every(isValidQuizEntry)) {
    return { ok: false, error: 'Invalid "stats.quizHistory" array.' };
  }

  return {
    ok: true,
    data: {
      version: 1,
      settings: {
        theme: normalizedTheme,
        voiceURI,
        ttsRate,
        ttsPitch,
        dailyGoal: normalizedGoal,
      },
      srs: validatedSrs,
      completedLessons: [...new Set(raw.completedLessons)],
      bookmarks: [...new Set(raw.bookmarks)],
      stats: {
        streakDays,
        lastActiveDate,
        totalReviewed,
        quizHistory,
      },
    },
  };
}

export function loadAppState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed: unknown = JSON.parse(raw);
    const result = validateBackupPayload(parsed);
    return result.ok ? result.data : createDefaultState();
  } catch {
    return createDefaultState();
  }
}

export function saveAppState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function serializeBackup(state: AppState): string {
  const payload: AppBackupPayload = {
    ...state,
    exportedAtUtc: new Date().toISOString(),
  };
  return JSON.stringify(payload, null, 2);
}

export function getUtcDateKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function updateStreakStats(stats: UserStats, now = new Date()): UserStats {
  const today = getUtcDateKey(now);
  if (stats.lastActiveDate === today) {
    return stats;
  }
  if (!stats.lastActiveDate) {
    return {
      ...stats,
      streakDays: 1,
      lastActiveDate: today,
    };
  }
  const prevMs = Date.parse(`${stats.lastActiveDate}T00:00:00.000Z`);
  const todayMs = Date.parse(`${today}T00:00:00.000Z`);
  const diffDays = Math.round((todayMs - prevMs) / 86_400_000);

  return {
    ...stats,
    streakDays: diffDays === 1 ? stats.streakDays + 1 : 1,
    lastActiveDate: today,
  };
}
