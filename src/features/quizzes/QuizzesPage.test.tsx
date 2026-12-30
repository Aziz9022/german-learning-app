import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppStateProvider } from '../../app/AppStateContext';
import { STORAGE_KEY } from '../../lib/storage';
import { clearDataCache } from '../../lib/vocabData';
import type { QuizItem } from '../../types/content';
import { QuizzesPage } from './QuizzesPage';

const MOCK_QUIZZES: QuizItem[] = [
  {
    id: 'art-1',
    type: 'article',
    cefr: 'A1',
    prompt: 'Hund',
    hint: 'dog',
    options: ['der', 'die', 'das'],
    answer: 'der',
    explanation: 'der Hund (masculine)',
    sourceRef: 'notes2/NOUNS/THINGS.md',
  },
  {
    id: 'cloze-1',
    type: 'cloze',
    cefr: 'C1',
    prompt: 'Der Minister erklärte, er _____ (sein) bereit.',
    hint: 'Konjunktiv I',
    answer: 'sei',
    explanation: 'Konjunktiv I of sein is sei.',
    sourceRef: 'scripts/data/c1C2LessonsSeed.ts',
    category: 'Konjunktiv I',
  },
  {
    id: 'cloze-2',
    type: 'cloze',
    cefr: 'C1',
    prompt: 'Man darf das nicht außer _____ (Acht) lassen.',
    hint: 'Nomen-Verb',
    answer: 'Acht',
    explanation: 'außer Acht lassen',
    sourceRef: 'scripts/data/c1C2VocabSeed.ts',
    category: 'Nomen-Verb-Verbindungen',
  },
];

describe('QuizzesPage', () => {
  beforeEach(() => {
    window.localStorage.clear();
    clearDataCache();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => MOCK_QUIZZES,
    } as Response);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearDataCache();
  });

  it('prevents double-submit on Article Blitz and records round score', async () => {
    render(
      <MemoryRouter>
        <AppStateProvider>
          <QuizzesPage />
        </AppStateProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Hund')).toBeInTheDocument();
    const derBtn = screen.getByRole('button', { name: 'der' });
    fireEvent.click(derBtn);

    expect(derBtn).toBeDisabled();
    expect(screen.getByText(/Richtig!/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /See Summary/i }));
    expect(screen.getByText(/Score: 1 \/ 1 \(100%\)/i)).toBeInTheDocument();

    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}');
    expect(saved.stats.quizHistory).toHaveLength(1);
    expect(saved.stats.quizHistory[0].score).toBe(1);
  });

  it('keeps wrong cloze input visible, supports Retry missed items, and handles empty CEFR filter', async () => {
    render(
      <MemoryRouter>
        <AppStateProvider>
          <QuizzesPage />
        </AppStateProvider>
      </MemoryRouter>,
    );

    await screen.findByText('Hund');

    // Open collapsed Quiz Mode & Level drawer
    fireEvent.click(screen.getByRole('button', { name: /Quiz Mode & Level/i }));

    // Empty filter edge case: Article Blitz + C2 -> 0 items
    fireEvent.click(screen.getByRole('button', { name: 'C2' }));
    expect(screen.getByText(/No questions match this mode & CEFR level/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Reset filters/i }));

    // Switch to Fill-in-the-Blank + C1
    fireEvent.click(screen.getByRole('button', { name: 'Fill-in-the-Blank' }));
    fireEvent.click(screen.getByRole('button', { name: 'C1' }));

    const input = await screen.findByRole('textbox', { name: /Fill in the blank answer/i });
    fireEvent.change(input, { target: { value: 'falscheAntwort' } });
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));

    // Typed wrong input remains visible in input box
    expect(input).toHaveValue('falscheAntwort');
    expect(screen.getByText(/Incorrect — Correct answer:/i)).toBeInTheDocument();

    // Advance to second question and answer correctly
    fireEvent.click(screen.getByRole('button', { name: /Next Question/i }));
    const input2 = await screen.findByRole('textbox', { name: /Fill in the blank answer/i });
    const prompt2 = screen.getByRole('heading', { level: 2 }).textContent ?? '';
    const rightAns = prompt2.includes('Minister') ? 'sei' : 'Acht';

    fireEvent.change(input2, { target: { value: rightAns } });
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    fireEvent.click(screen.getByRole('button', { name: /See Summary/i }));

    expect(screen.getByText(/Score: 1 \/ 2 \(50%\)/i)).toBeInTheDocument();
    const retryBtn = screen.getByRole('button', { name: /Retry missed items \(1\)/i });
    fireEvent.click(retryBtn);

    expect(screen.getByText(/Question 1 of 1/i)).toBeInTheDocument();
  });
});
