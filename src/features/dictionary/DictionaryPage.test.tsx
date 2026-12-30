import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppStateProvider } from '../../app/AppStateContext';
import { clearDataCache } from '../../lib/vocabData';
import type { TopicSet, VocabItem } from '../../types/content';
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
  {
    id: 'topic-house-bidet',
    german: 'Bidet',
    article: 'das',
    gender: 'neuter',
    type: 'noun',
    cefr: 'A1',
    english: 'bidet',
    exampleDe: 'das Bidet',
    exampleEn: 'bidet (House)',
    category: 'topic',
    tags: ['House', 'note6', 'topic'],
    source: 'note6/das Badezimmer 72 bathroom.md',
  },
];

const MOCK_TOPICS: TopicSet[] = [
  {
    id: 'topic-house-badezimmer',
    topic: 'House',
    titleDe: 'das Badezimmer',
    titleEn: 'bathroom',
    article: 'das',
    cefr: 'A1',
    subtopics: ['die Zahnpflege'],
    vocabIds: ['topic-house-bidet'],
  },
];

describe('DictionaryPage', () => {
  beforeEach(() => {
    window.localStorage.clear();
    clearDataCache();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('topics.json')) {
        return { ok: true, json: async () => MOCK_TOPICS } as Response;
      }
      return { ok: true, json: async () => MOCK_VOCAB } as Response;
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearDataCache();
  });

  it('searches, filters by gender and Browse by Topic, and renders safe external links', async () => {
    render(
      <MemoryRouter>
        <AppStateProvider>
          <DictionaryPage />
        </AppStateProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Tisch')).toBeInTheDocument();
    expect(screen.getByText('Katze')).toBeInTheDocument();

    // Browse by Topic filter
    fireEvent.click(screen.getByRole('button', { name: /Browse by Topic/i }));
    fireEvent.click(screen.getByRole('button', { name: 'House (1)' }));
    expect(screen.queryByText('Tisch')).not.toBeInTheDocument();
    expect(screen.getByText('Bidet')).toBeInTheDocument();
    expect(screen.getByText(/das Badezimmer/i)).toBeInTheDocument();

    // Clear topic and filter by gender: die
    fireEvent.click(screen.getByRole('button', { name: 'All Topics' }));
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
