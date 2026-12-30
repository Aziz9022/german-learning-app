import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppStateProvider } from '../../app/AppStateContext';
import { STORAGE_KEY } from '../../lib/storage';
import { clearDataCache } from '../../lib/vocabData';
import type { GrammarUnit, LessonDetail, LessonSummary } from '../../types/content';
import { GrammarPage } from './GrammarPage';

const MOCK_UNITS: GrammarUnit[] = [
  {
    id: 'grammar-a1-articles',
    cefr: 'A1',
    order: 1,
    title: 'Definite Articles (der, die, das)',
    summary: 'Gender-matched German articles in the nominative case.',
    ruleExplanation: 'Every German noun carries masculine, feminine, or neuter gender.',
    formulaRows: [
      { label: 'Masculine', pattern: 'der + Noun', example: 'der Tisch' },
      { label: 'Feminine', pattern: 'die + Noun', example: 'die Katze' },
    ],
    examples: [
      { de: 'Der Tisch ist groß.', en: 'The table is big.', highlight: 'Der' },
    ],
    keyVocabulary: [{ word: 'Tisch', gloss: 'table', article: 'der' }],
    quickChecks: [
      {
        id: 'qc-1',
        prompt: 'Which article matches "Tisch"?',
        options: ['der', 'die', 'das'],
        answer: 'der',
        explanation: 'Tisch is masculine (der Tisch).',
      },
    ],
    referenceLessonIds: ['notes1-chapter-1'],
  },
  {
    id: 'grammar-c1-konjunktiv-1',
    cefr: 'C1',
    order: 1,
    title: 'Konjunktiv I: Indirect Speech',
    summary: 'Neutral journalistic reporting.',
    ruleExplanation: 'Use Konjunktiv I for reported statements in formal news.',
    formulaRows: [{ label: '3rd sg', pattern: 'er/sie sei', example: 'Er sagte, er sei bereit.' }],
    examples: [{ de: 'Er sagte, er sei bereit.', en: 'He said he was ready.' }],
    keyVocabulary: [{ word: 'erklären', gloss: 'to declare' }],
    quickChecks: [
      {
        id: 'qc-c1',
        prompt: 'Reported form of "sein": Er sagte, er ___ bereit.',
        options: ['sei', 'ist'],
        answer: 'sei',
        explanation: 'Konjunktiv I of sein is sei.',
      },
    ],
    referenceLessonIds: ['adv-konjunktiv-1'],
  },
];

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
      if (url.includes('grammarUnits.json')) {
        return { ok: true, json: async () => MOCK_UNITS } as Response;
      }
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

  it('renders Interactive Grammar Lab with Quick Check, Dictionary links, and collapsed Reference Notes', async () => {
    render(
      <MemoryRouter>
        <AppStateProvider>
          <GrammarPage />
        </AppStateProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText(/Every German noun carries masculine/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /der Tisch/i })).toHaveAttribute(
      'href',
      '/dictionary?q=Tisch',
    );

    // Quick Check interaction
    fireEvent.click(screen.getByRole('button', { name: 'der' }));
    expect(screen.getByText(/Richtig!/i)).toBeInTheDocument();

    // Reference Notes accordion starts collapsed
    expect(screen.queryByAltText('Lip chart')).not.toBeInTheDocument();

    // Expand Reference Notes accordion and verify table + image fallback
    fireEvent.click(screen.getByRole('button', { name: /View Reference Notes \/ Original Diagrams/i }));
    expect(await screen.findByText('Mann')).toBeInTheDocument();
    const img = screen.getByAltText('Lip chart');
    expect(img.getAttribute('src')).toMatch(/^\.?\/assets\/7bf00004-image\.webp$/);
    fireEvent.error(img);
    expect(await screen.findByText(/Image unavailable: Lip chart/i)).toBeInTheDocument();

    // Switch to C1 tab and bookmark/complete unit
    fireEvent.click(screen.getByRole('button', { name: /C1 \(1\)/i }));
    expect(await screen.findByText(/Use Konjunktiv I for reported statements/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Bookmark' }));
    fireEvent.click(screen.getByRole('button', { name: 'Mark Completed' }));

    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}');
    expect(saved.bookmarks).toContain('grammar-c1-konjunktiv-1');
    expect(saved.completedLessons).toContain('grammar-c1-konjunktiv-1');
  });
});
