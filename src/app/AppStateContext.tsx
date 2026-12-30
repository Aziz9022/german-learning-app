import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  createDefaultState,
  loadAppState,
  saveAppState,
  updateStreakStats,
} from '../lib/storage';
import type { AppState, QuizHistoryEntry, SrsCardState, UserSettings } from '../types/appState';

interface AppStateContextValue {
  state: AppState;
  updateSettings: (patch: Partial<UserSettings>) => void;
  toggleTheme: () => void;
  recordFlashcardReview: (vocabId: string, cardState: SrsCardState) => void;
  toggleLessonCompleted: (lessonId: string) => void;
  toggleBookmark: (lessonId: string) => void;
  recordQuizResult: (entry: Omit<QuizHistoryEntry, 'id' | 'completedAtUtc'>) => void;
  replaceStateFromImport: (next: AppState) => void;
  resetProgress: () => void;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadAppState());

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'dark') {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
  }, [state.settings.theme]);

  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        theme: prev.settings.theme === 'light' ? 'dark' : 'light',
      },
    }));
  }, []);

  const replaceStateFromImport = useCallback((next: AppState) => {
    setState(next);
  }, []);

  const recordFlashcardReview = useCallback((vocabId: string, cardState: SrsCardState) => {
    setState((prev) => {
      const updatedStats = updateStreakStats(prev.stats);
      return {
        ...prev,
        srs: {
          ...prev.srs,
          [vocabId]: cardState,
        },
        stats: {
          ...updatedStats,
          totalReviewed: updatedStats.totalReviewed + 1,
        },
      };
    });
  }, []);

  const toggleLessonCompleted = useCallback((lessonId: string) => {
    setState((prev) => {
      const exists = prev.completedLessons.includes(lessonId);
      const completedLessons = exists
        ? prev.completedLessons.filter((id) => id !== lessonId)
        : [...prev.completedLessons, lessonId];
      const stats = exists ? prev.stats : updateStreakStats(prev.stats);
      return {
        ...prev,
        completedLessons,
        stats,
      };
    });
  }, []);

  const toggleBookmark = useCallback((lessonId: string) => {
    setState((prev) => {
      const exists = prev.bookmarks.includes(lessonId);
      const bookmarks = exists
        ? prev.bookmarks.filter((id) => id !== lessonId)
        : [...prev.bookmarks, lessonId];
      return {
        ...prev,
        bookmarks,
      };
    });
  }, []);

  const recordQuizResult = useCallback(
    (entry: Omit<QuizHistoryEntry, 'id' | 'completedAtUtc'>) => {
      setState((prev) => {
        const updatedStats = updateStreakStats(prev.stats);
        const newRecord: QuizHistoryEntry = {
          ...entry,
          id: `quiz-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          completedAtUtc: new Date().toISOString(),
        };
        return {
          ...prev,
          stats: {
            ...updatedStats,
            quizHistory: [...updatedStats.quizHistory, newRecord],
          },
        };
      });
    },
    [],
  );

  const resetProgress = useCallback(() => {
    setState((prev) => {
      const fresh = createDefaultState();
      return {
        ...fresh,
        settings: prev.settings,
      };
    });
  }, []);

  const value = useMemo<AppStateContextValue>(
    () => ({
      state,
      updateSettings,
      toggleTheme,
      recordFlashcardReview,
      toggleLessonCompleted,
      toggleBookmark,
      recordQuizResult,
      replaceStateFromImport,
      resetProgress,
    }),
    [
      state,
      updateSettings,
      toggleTheme,
      recordFlashcardReview,
      toggleLessonCompleted,
      toggleBookmark,
      recordQuizResult,
      replaceStateFromImport,
      resetProgress,
    ],
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) {
    throw new Error('useAppState must be used within AppStateProvider');
  }
  return ctx;
}
