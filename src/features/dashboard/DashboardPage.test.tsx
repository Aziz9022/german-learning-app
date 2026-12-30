import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppStateProvider } from '../../app/AppStateContext';
import { STORAGE_KEY } from '../../lib/storage';
import { DashboardPage } from './DashboardPage';

describe('DashboardPage', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        totals: {
          vocabEntries: 2924,
          grammarUnitsGenerated: 24,
          botScenariosGenerated: 49,
        },
      }),
    } as Response);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows onboarding empty state and real zeroed stats for a fresh user', async () => {
    render(
      <MemoryRouter>
        <AppStateProvider>
          <DashboardPage />
        </AppStateProvider>
      </MemoryRouter>,
    );

    expect(
      await screen.findByText(/2,924 A1–C2 vocabulary & phrase entries, 24 interactive grammar units, and 49 role-play scenarios ready offline/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/Ready to begin\? Pick your first activity/i)).toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('hides onboarding state and displays real stats from localStorage', async () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        settings: {
          theme: 'light',
          voiceURI: '',
          ttsRate: 1.0,
          ttsPitch: 1.0,
          dailyGoal: 20,
        },
        srs: {},
        completedLessons: ['notes1-chapter-1', 'notes1-chapter-2'],
        bookmarks: ['notes1-chapter-1'],
        stats: {
          streakDays: 5,
          lastActiveDate: '2026-12-30',
          totalReviewed: 42,
          quizHistory: [
            {
              id: 'q1',
              mode: 'article',
              score: 9,
              total: 10,
              completedAtUtc: '2026-12-30T10:00:00.000Z',
            },
          ],
        },
      }),
    );

    render(
      <MemoryRouter>
        <AppStateProvider>
          <DashboardPage />
        </AppStateProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('5 days')).toBeInTheDocument();
    expect(screen.getByText('42')).toBeInTheDocument();
    expect(screen.getByText('90%')).toBeInTheDocument();
    expect(screen.queryByText(/Ready to begin\?/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Hear Greeting/i }));
  });
});
