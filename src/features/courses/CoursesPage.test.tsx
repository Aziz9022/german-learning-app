import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppStateProvider } from '../../app/AppStateContext';
import { STORAGE_KEY } from '../../lib/storage';
import { clearDataCache } from '../../lib/vocabData';
import type { CourseTrack } from '../../types/content';
import { CoursesPage } from './CoursesPage';

const MOCK_COURSES: CourseTrack[] = [
  {
    cefr: 'A1',
    title: 'A1 Foundation Track',
    description: 'Build core articles, greetings, and everyday survival German.',
    modules: [
      {
        id: 'mod-a1-1',
        cefr: 'A1',
        order: 1,
        title: 'First Contacts & Nouns',
        goal: 'Master der/die/das and basic introductions.',
        grammarUnitId: 'grammar-a1-articles',
        vocabCategoryHint: 'Nouns & Phrases',
        scenarioId: 'cafe-ordering',
        quizModeHint: 'article',
      },
    ],
  },
  {
    cefr: 'C2',
    title: 'C2 Mastery Track',
    description: 'Precision rhetoric, academic nuance, and formal register.',
    modules: [
      {
        id: 'mod-c2-1',
        cefr: 'C2',
        order: 1,
        title: 'Formal Concession & Register',
        goal: 'Control modal particles and academic clauses.',
        grammarUnitId: 'grammar-c2-particles',
        vocabCategoryHint: 'Phrases & Idioms',
        scenarioId: 'policy-debate',
        quizModeHint: 'cloze',
      },
    ],
  },
];

describe('CoursesPage', () => {
  beforeEach(() => {
    window.localStorage.clear();
    clearDataCache();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => MOCK_COURSES,
    } as Response);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearDataCache();
  });

  it('renders CEFR tracks, chained step links, and persists step completion toggles', async () => {
    render(
      <MemoryRouter>
        <AppStateProvider>
          <CoursesPage />
        </AppStateProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('A1 Foundation Track')).toBeInTheDocument();
    expect(screen.getByText('First Contacts & Nouns')).toBeInTheDocument();

    // Verify deep links
    const openLinks = screen.getAllByRole('link', { name: 'Open' });
    expect(openLinks[0]).toHaveAttribute('href', '/grammar?unit=grammar-a1-articles');
    expect(openLinks[1]).toHaveAttribute('href', '/flashcards?cefr=A1&deck=phrase');
    expect(openLinks[2]).toHaveAttribute('href', '/practice?scenario=cafe-ordering');
    expect(openLinks[3]).toHaveAttribute('href', '/quizzes?mode=article&cefr=A1');

    // Toggle Grammar Unit step completion -> updates progress and Next Step CTA
    fireEvent.click(
      screen.getByRole('button', {
        name: /Toggle Grammar Unit completion for First Contacts & Nouns/i,
      }),
    );

    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}');
    expect(saved.completedLessons).toContain('grammar-a1-articles');
    expect(screen.getByText('1/4')).toBeInTheDocument();

    // Switch to C2 Track
    fireEvent.click(screen.getByRole('button', { name: /C2/i }));
    expect(screen.getByText('C2 Mastery Track')).toBeInTheDocument();
  });
});
