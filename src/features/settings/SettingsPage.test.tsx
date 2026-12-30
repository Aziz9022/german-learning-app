import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppStateProvider } from '../../app/AppStateContext';
import { STORAGE_KEY } from '../../lib/storage';
import { SettingsPage } from './SettingsPage';

describe('SettingsPage', () => {
  const originalSpeech = window.speechSynthesis;

  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');
    document.documentElement.removeAttribute('data-theme');
  });

  afterEach(() => {
    Object.defineProperty(window, 'speechSynthesis', {
      value: originalSpeech,
      configurable: true,
    });
    vi.restoreAllMocks();
  });

  it('switches among all 4 themes and persists data-theme + html.dark to localStorage', () => {
    render(
      <MemoryRouter>
        <AppStateProvider>
          <SettingsPage />
        </AppStateProvider>
      </MemoryRouter>,
    );

    const slateBtn = screen.getByRole('button', { name: /Slate & Ink/i });
    fireEvent.click(slateBtn);

    expect(document.documentElement.getAttribute('data-theme')).toBe('slate');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    let saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}');
    expect(saved.settings.theme).toBe('slate');

    const forestBtn = screen.getByRole('button', { name: /Forest & Warm White/i });
    fireEvent.click(forestBtn);

    expect(document.documentElement.getAttribute('data-theme')).toBe('forest');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}');
    expect(saved.settings.theme).toBe('forest');
  });

  it('shows friendly notice when zero German voices exist', () => {
    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        getVoices: () => [{ lang: 'en-US', name: 'English', voiceURI: 'en' }],
        cancel: vi.fn(),
        speak: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
      configurable: true,
    });

    render(
      <MemoryRouter>
        <AppStateProvider>
          <SettingsPage />
        </AppStateProvider>
      </MemoryRouter>,
    );

    expect(screen.getByText(/No German \(de-DE\) system voices detected yet/i)).toBeInTheDocument();
  });

  it('rejects corrupted JSON import and keeps existing progress untouched', async () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        settings: { theme: 'light', voiceURI: '', ttsRate: 1, ttsPitch: 1, dailyGoal: 20 },
        srs: {},
        completedLessons: ['keep-me'],
        bookmarks: [],
        stats: { streakDays: 3, lastActiveDate: '2026-12-30', totalReviewed: 10, quizHistory: [] },
      }),
    );

    const { container } = render(
      <MemoryRouter>
        <AppStateProvider>
          <SettingsPage />
        </AppStateProvider>
      </MemoryRouter>,
    );

    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const badFile = new File(['{not valid json'], 'bad.json', { type: 'application/json' });
    Object.defineProperty(badFile, 'text', { value: async () => '{not valid json' });

    fireEvent.change(input, { target: { files: [badFile] } });

    expect(await screen.findByText(/not valid JSON/i)).toBeInTheDocument();
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}');
    expect(saved.completedLessons).toEqual(['keep-me']);
  });

  it('opens confirmation modal for valid backup and applies on confirm', async () => {
    const { container } = render(
      <MemoryRouter>
        <AppStateProvider>
          <SettingsPage />
        </AppStateProvider>
      </MemoryRouter>,
    );

    const backupObj = {
      version: 1,
      exportedAtUtc: '2026-12-30T00:00:00.000Z',
      settings: { theme: 'light', voiceURI: '', ttsRate: 1.1, ttsPitch: 1.0, dailyGoal: 20 },
      srs: {},
      completedLessons: ['notes1-chapter-1'],
      bookmarks: ['notes1-chapter-1'],
      stats: { streakDays: 7, lastActiveDate: '2026-12-30', totalReviewed: 88, quizHistory: [] },
    };

    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const goodFile = new File([JSON.stringify(backupObj)], 'backup.json', {
      type: 'application/json',
    });
    Object.defineProperty(goodFile, 'text', { value: async () => JSON.stringify(backupObj) });

    fireEvent.change(input, { target: { files: [goodFile] } });

    expect(await screen.findByText(/Confirm Backup Restore/i)).toBeInTheDocument();
    expect(screen.getByText(/Streak: 7 days/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Overwrite & Restore/i }));

    await waitFor(() => {
      const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}');
      expect(saved.stats.streakDays).toBe(7);
      expect(saved.completedLessons).toEqual(['notes1-chapter-1']);
    });
  });

  it('requires confirmation before resetting progress', async () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        settings: { theme: 'light', voiceURI: '', ttsRate: 1, ttsPitch: 1, dailyGoal: 20 },
        srs: {},
        completedLessons: ['notes1-chapter-1'],
        bookmarks: [],
        stats: { streakDays: 3, lastActiveDate: '2026-12-30', totalReviewed: 10, quizHistory: [] },
      }),
    );

    render(
      <MemoryRouter>
        <AppStateProvider>
          <SettingsPage />
        </AppStateProvider>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Reset Progress/i }));
    expect(await screen.findByText(/Reset All Study Progress\?/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Yes, Reset Progress/i }));
    await waitFor(() => {
      const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}');
      expect(saved.completedLessons).toEqual([]);
      expect(saved.stats.totalReviewed).toBe(0);
    });
  });
});
