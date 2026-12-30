import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppStateProvider } from '../../app/AppStateContext';
import { STORAGE_KEY } from '../../lib/storage';
import { clearDataCache } from '../../lib/vocabData';
import type { GrammarUnit } from '../../types/content';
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
      { label: 'Masculine', pattern: 'der + Noun', example: 'der Tisch', note: 'Common objects' },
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
    extraNotes: ['Compound nouns inherit the gender of their final component.'],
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
    extraNotes: ['Fall back to Konjunktiv II when Konjunktiv I equals Indikativ.'],
  },
];

describe('GrammarPage', () => {
  beforeEach(() => {
    window.localStorage.clear();
    clearDataCache();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => MOCK_UNITS,
    } as Response);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearDataCache();
  });

  it('renders Interactive Grammar Lab, Quick Check, Extra Notes accordion, and Hide Units toggle', async () => {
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

    // Hide Units panel toggle removes sidebar cleanly
    expect(screen.getByRole('complementary', { name: /Grammar units/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Hide Units/i }));
    expect(screen.queryByRole('complementary', { name: /Grammar units/i })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Show Units/i }));
    expect(screen.getByRole('complementary', { name: /Grammar units/i })).toBeInTheDocument();

    // Quick Check interaction
    fireEvent.click(screen.getByRole('button', { name: 'der' }));
    expect(screen.getByText(/Richtig!/i)).toBeInTheDocument();

    // Extra Examples & Notes accordion starts collapsed and expands on click
    expect(screen.queryByText(/Compound nouns inherit/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Extra Examples & Notes/i }));
    expect(screen.getByText(/Compound nouns inherit/i)).toBeInTheDocument();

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
