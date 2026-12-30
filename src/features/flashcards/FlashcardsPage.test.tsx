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

  it('flips card with Space, shows interval previews, supports Undo and Star, and avoids repeating reviewed cards on return', async () => {
    const { unmount } = render(
      <MemoryRouter>
        <AppStateProvider>
          <FlashcardsPage />
        </AppStateProvider>
      </MemoryRouter>,
    );

    // Disable shuffle so deterministic order starts with noun-hund
    await screen.findByText(/Card 1 of 2/i);
    fireEvent.click(screen.getByRole('button', { name: /Deck & Level Filters/i }));
    fireEvent.click(screen.getByRole('button', { name: /Shuffle On/i }));

    expect(await screen.findByText('der Hund')).toBeInTheDocument();

    // Star card persists
    fireEvent.click(screen.getByRole('button', { name: /Star Hund/i }));

    // Speak button should not flip the card
    fireEvent.click(screen.getByRole('button', { name: /Speak Hund/i }));
    expect(screen.queryByText('dog')).not.toBeInTheDocument();

    // Flip with Space key -> interval previews appear
    const card = screen.getByRole('button', { name: /Flashcard front for Hund/i });
    fireEvent.keyDown(card, { key: ' ' });
    expect(screen.getByText('dog')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Again \(10m\)/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Good \(1d\)/i })).toBeInTheDocument();

    // Rate "Good" -> advances to verb-gehen and saves SM-2 + reviewedTodayIds
    fireEvent.click(screen.getByRole('button', { name: /Good/i }));
    expect(screen.getByText('gehen')).toBeInTheDocument();

    // Undo restores noun-hund and its unreviewed SRS state
    fireEvent.click(screen.getByRole('button', { name: /Undo \(Hund\)/i }));
    expect(screen.getByText('der Hund')).toBeInTheDocument();
    let saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}');
    expect(saved.stats.totalReviewed).toBe(0);
    expect(saved.srs['noun-hund']).toBeUndefined();

    // Re-rate noun-hund Good, then leave and return -> should resume at gehen, NOT repeat Hund
    fireEvent.click(screen.getByRole('button', { name: /Good/i }));
    saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}');
    expect(saved.stats.totalReviewed).toBe(1);
    expect(saved.starredVocabIds).toContain('noun-hund');
    expect(saved.flashcardSession.reviewedIds).toContain('noun-hund');

    unmount();

    render(
      <MemoryRouter>
        <AppStateProvider>
          <FlashcardsPage />
        </AppStateProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('gehen')).toBeInTheDocument();
    expect(screen.queryByText('der Hund')).not.toBeInTheDocument();
  });

  it('supports Type-the-Answer with Umlaut toolbar and handles empty filter reset', async () => {
    render(
      <MemoryRouter>
        <AppStateProvider>
          <FlashcardsPage />
        </AppStateProvider>
      </MemoryRouter>,
    );

    await screen.findByText(/Card 1 of 2/i);
    fireEvent.click(screen.getByRole('button', { name: /Deck & Level Filters/i }));

    // Empty filter state
    fireEvent.click(screen.getByRole('button', { name: 'Compound Words' }));
    expect(screen.getByText(/No cards match this filter/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Reset filters/i }));

    // Switch to Type-the-Answer mode + EN -> DE direction
    fireEvent.click(screen.getByRole('button', { name: 'Type-the-Answer' }));
    fireEvent.click(screen.getByRole('button', { name: 'EN → DE' }));

    const answerInput = await screen.findByRole('textbox', { name: /Type your answer/i });
    fireEvent.click(screen.getByRole('button', { name: 'ä' }));
    expect(answerInput).toHaveValue('ä');
  });
});
