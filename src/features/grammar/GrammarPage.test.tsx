import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppStateProvider } from '../../app/AppStateContext';
import { STORAGE_KEY } from '../../lib/storage';
import { clearDataCache } from '../../lib/vocabData';
import type { LessonDetail, LessonSummary } from '../../types/content';
import { GrammarPage } from './GrammarPage';

const MOCK_LESSONS: LessonSummary[] = [
  {
    id: 'notes1-chapter-1',
    collection: 'notes1',
    section: 'General',
    title: 'CHAPTER 1',
    order: 1,
    cefr: 'A1',
    summary: 'Intro to German',
    tags: ['notes1'],
    contentPath: 'data/lessons/notes1-chapter-1.json',
    imageCount: 1,
    sourcePath: 'notes1/CHAPTER 1.md',
  },
  {
    id: 'adv-konjunktiv-1',
    collection: 'advanced',
    section: 'C1–C2 Advanced Grammar',
    title: 'Konjunktiv I: Indirect Speech',
    order: 1,
    cefr: 'C1',
    summary: 'Reported speech',
    tags: ['c1'],
    contentPath: 'data/lessons/adv-konjunktiv-1.json',
    imageCount: 0,
    sourcePath: 'scripts/data/c1C2LessonsSeed.ts',
  },
];

const MOCK_DETAILS: Record<string, LessonDetail> = {
  'data/lessons/notes1-chapter-1.json': {
    ...MOCK_LESSONS[0],
    markdown: `# Chapter 1\n\n| DE | EN |\n| --- | --- |\n| Mann | man |\n\n![Lip chart](assets/7bf00004-image.webp)`,
  },
  'data/lessons/adv-konjunktiv-1.json': {
    ...MOCK_LESSONS[1],
    markdown: `# Konjunktiv I\n\nEr sagte, er **sei** bereit.`,
  },
};

describe('GrammarPage', () => {
  beforeEach(() => {
    window.localStorage.clear();
    clearDataCache();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('lessons.json')) {
        return { ok: true, json: async () => MOCK_LESSONS } as Response;
      }
      const matchKey = Object.keys(MOCK_DETAILS).find((k) => url.includes(k));
      if (matchKey) {
        return { ok: true, json: async () => MOCK_DETAILS[matchKey] } as Response;
      }
      return { ok: false, status: 404 } as Response;
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearDataCache();
  });

  it('renders tables and images with fallback, filters by CEFR, and toggles bookmark/completed', async () => {
    render(
      <MemoryRouter>
        <AppStateProvider>
          <GrammarPage />
        </AppStateProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Mann')).toBeInTheDocument();
    const img = screen.getByAltText('Lip chart');
    expect(img.getAttribute('src')).toMatch(/^\.?\/assets\/7bf00004-image\.webp$/);

    // Simulate broken image -> clean fallback box
    fireEvent.error(img);
    expect(await screen.findByText(/Image unavailable: Lip chart/i)).toBeInTheDocument();

    // Filter by C1
    fireEvent.click(screen.getByRole('button', { name: 'C1' }));
    expect(await screen.findByText(/Er sagte, er/i)).toBeInTheDocument();

    // Bookmark and mark completed
    fireEvent.click(screen.getByRole('button', { name: 'Bookmark' }));
    fireEvent.click(screen.getByRole('button', { name: 'Mark Completed' }));

    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}');
    expect(saved.bookmarks).toContain('adv-konjunktiv-1');
    expect(saved.completedLessons).toContain('adv-konjunktiv-1');
  });
});
