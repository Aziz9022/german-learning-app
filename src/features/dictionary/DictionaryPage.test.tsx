import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppStateProvider } from '../../app/AppStateContext';
import { clearDataCache } from '../../lib/vocabData';
import type { VocabItem } from '../../types/content';
import { DictionaryPage } from './DictionaryPage';

const MOCK_VOCAB: VocabItem[] = [
  {
    id: 'n-tisch',
    german: 'Tisch',
    article: 'der',
    gender: 'masculine',
    type: 'noun',
    cefr: 'A1',
    english: 'table',
    exampleDe: 'Der Tisch ist aus Holz.',
    exampleEn: 'The table is made of wood.',
    category: 'Things',
    tags: ['things'],
    source: 'notes2/NOUNS/THINGS.md',
  },
  {
    id: 'n-katze',
    german: 'Katze',
    article: 'die',
    gender: 'feminine',
    type: 'noun',
    cefr: 'A1',
    english: 'cat',
    exampleDe: 'Die Katze schläft.',
    exampleEn: 'The cat is sleeping.',
    category: 'Things',
    tags: ['things'],
    source: 'notes2/NOUNS/THINGS.md',
  },
];

describe('DictionaryPage', () => {
  beforeEach(() => {
    window.localStorage.clear();
    clearDataCache();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('lessons.json')) {
        return { ok: true, json: async () => [] } as Response;
      }
      return { ok: true, json: async () => MOCK_VOCAB } as Response;
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearDataCache();
  });

  it('searches, filters by gender, and renders safe external links', async () => {
    render(
      <MemoryRouter>
        <AppStateProvider>
          <DictionaryPage />
        </AppStateProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Tisch')).toBeInTheDocument();
    expect(screen.getByText('Katze')).toBeInTheDocument();

    // Open collapsed filters and select gender: die
    fireEvent.click(screen.getByRole('button', { name: /Type, Gender & Level Filters/i }));
    fireEvent.click(screen.getByRole('button', { name: 'die' }));
    expect(screen.queryByText('Tisch')).not.toBeInTheDocument();
    expect(screen.getByText('Katze')).toBeInTheDocument();

    // Open Lookup popover on Katze card to access external links
    fireEvent.click(screen.getByRole('button', { name: /Lookup/i }));
    const wiktionaryLink = screen.getByRole('link', { name: /Wiktionary/i });
    expect(wiktionaryLink).toHaveAttribute('target', '_blank');
    expect(wiktionaryLink).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('shows no-match empty state with external lookup links', async () => {
    render(
      <MemoryRouter>
        <AppStateProvider>
          <DictionaryPage />
        </AppStateProvider>
      </MemoryRouter>,
    );

    await screen.findByText('Tisch');
    const searchInput = screen.getByRole('searchbox', { name: /Search German or English word/i });
    fireEvent.change(searchInput, { target: { value: 'Quantenphysik' } });

    expect(screen.getByText(/No local matches found for "Quantenphysik"/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /DWDS/i })).toHaveAttribute(
      'href',
      'https://www.dwds.de/wb/Quantenphysik',
    );
  });
});
