import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppStateProvider } from '../../app/AppStateContext';
import { STORAGE_KEY } from '../../lib/storage';
import { clearDataCache } from '../../lib/vocabData';
import type { VocabItem } from '../../types/content';
import { FlashcardsPage } from './FlashcardsPage';

const MOCK_VOCAB: VocabItem[] = [
  {
    id: 'noun-hund',
    german: 'Hund',
    article: 'der',
    gender: 'masculine',
    type: 'noun',
    cefr: 'A1',
    english: 'dog',
    exampleDe: 'Der Hund bellt laut.',
    exampleEn: 'The dog barks loudly.',
    category: 'Things',
    tags: ['things'],
    source: 'notes2/NOUNS/THINGS.md',
  },
  {
    id: 'verb-gehen',
    german: 'gehen',
    article: null,
    gender: 'unknown',
    type: 'verb',
    cefr: 'A1',
    english: 'to go',
    exampleDe: 'Wir gehen nach Hause.',
    exampleEn: 'We are going home.',
    category: 'Verbs',
    tags: ['verbs'],
    source: 'notes2/VERBS/VERBS.md',
  },
];

describe('FlashcardsPage', () => {
  beforeEach(() => {
    window.localStorage.clear();
    clearDataCache();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => MOCK_VOCAB,
    } as Response);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearDataCache();
  });

  it('flips card with Space/click, plays TTS without flipping, and saves SM-2 ratings', async () => {
    render(
      <MemoryRouter>
        <AppStateProvider>
          <FlashcardsPage />
        </AppStateProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('der Hund')).toBeInTheDocument();

    // Speak button should not flip the card
    fireEvent.click(screen.getByRole('button', { name: /Speak Hund/i }));
    expect(screen.queryByText('dog')).not.toBeInTheDocument();

    // Flip with Space key
    const card = screen.getByRole('button', { name: /Flashcard front for Hund/i });
    fireEvent.keyDown(card, { key: ' ' });
    expect(screen.getByText('dog')).toBeInTheDocument();

    // Rate "Good" and verify persistence + advance to next card
    fireEvent.click(screen.getByRole('button', { name: /Good/i }));
    expect(screen.getByText('gehen')).toBeInTheDocument();

    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}');
    expect(saved.stats.totalReviewed).toBe(1);
    expect(saved.srs['noun-hund'].reps).toBe(1);
  });

  it('shows empty filter state with Reset filters button when deck has 0 matches', async () => {
    render(
      <MemoryRouter>
        <AppStateProvider>
          <FlashcardsPage />
        </AppStateProvider>
      </MemoryRouter>,
    );

    await screen.findByText('der Hund');
    fireEvent.click(screen.getByRole('button', { name: /Deck & Level Filters/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Compound Words' }));

    expect(screen.getByText(/No cards match this filter/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Reset filters/i }));

    expect(screen.getByText('der Hund')).toBeInTheDocument();

    // CEFR filter check (panel is still open, or ensure it toggles)
    fireEvent.click(screen.getByRole('button', { name: 'C1' }));
    expect(screen.getByText(/No cards match this filter/i)).toBeInTheDocument();
  });
});
