import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppStateProvider } from '../../app/AppStateContext';
import { clearStoryCache } from '../../lib/storyData';
import { clearDataCache } from '../../lib/vocabData';
import type { VocabItem } from '../../types/content';
import type { StoryDetail, StorySummary } from '../../types/stories';
import { StoriesPage } from './StoriesPage';

const MOCK_INDEX: StorySummary[] = [
  {
    id: 'story-a1-kaffee',
    title: 'Kaffee um sieben',
    cefr: 'A1',
    genre: 'Everyday & Slice of Life',
    wordCount: 12,
    readingMinutes: 1,
    dialogueRatio: 0.7,
    summaryEn: 'Ordering morning coffee.',
    source: 'builtin',
  },
  {
    id: 'story-b1-zug',
    title: 'Im Nachtzug',
    cefr: 'B1',
    genre: 'Travel & City',
    wordCount: 15,
    readingMinutes: 1,
    dialogueRatio: 0.5,
    summaryEn: 'Overnight sleeper trip.',
    source: 'builtin',
  },
];

const MOCK_A1: StoryDetail[] = [
  {
    ...MOCK_INDEX[0],
    wordGlosses: { morgen: 'morning', kaffee: 'coffee' },
    paragraphs: [
      {
        id: 'p1',
        sentences: ['Guten Morgen, Lukas!', 'Ich möchte einen Kaffee.'],
        en: 'Good morning, Lukas! I would like a coffee.',
      },
    ],
    keyVocab: [{ german: 'Kaffee', article: 'der', english: 'coffee' }],
    idioms: [{ phraseDe: 'Stimmt so!', meaningEn: 'Keep the change!' }],
    quiz: [
      {
        id: 'q1',
        prompt: 'Was möchte die Person?',
        options: ['Einen Kaffee', 'Einen Tee', 'Ein Brot'],
        answer: 'Einen Kaffee',
        explanation: 'The sentence says: Ich möchte einen Kaffee.',
      },
      {
        id: 'q2',
        prompt: 'Wie heißt der Freund?',
        options: ['Lukas', 'Ben', 'Max'],
        answer: 'Lukas',
        explanation: 'It greets Lukas.',
      },
      {
        id: 'q3',
        prompt: 'Wann spielt die Geschichte?',
        options: ['Am Morgen', 'Am Abend', 'In der Nacht'],
        answer: 'Am Morgen',
        explanation: 'Guten Morgen indicates morning.',
      },
    ],
  },
];

const MOCK_B1: StoryDetail[] = [
  {
    ...MOCK_INDEX[1],
    paragraphs: [
      {
        id: 'p1',
        sentences: ['Der Nachtzug rollte pünktlich aus dem Frankfurter Bahnhof.'],
        en: 'The night train rolled on time out of Frankfurt station.',
      },
    ],
    keyVocab: [],
    idioms: [],
    quiz: [],
  },
];

const MOCK_VOCAB: VocabItem[] = [
  {
    id: 'v-kaffee',
    german: 'Kaffee',
    article: 'der',
    gender: 'masculine',
    type: 'noun',
    cefr: 'A1',
    english: 'coffee',
    exampleDe: 'Ich trinke Kaffee.',
    exampleEn: 'I drink coffee.',
    category: 'Things',
    tags: [],
    source: 'notes2',
  },
];

describe('StoriesPage', () => {
  beforeEach(() => {
    window.localStorage.clear();
    clearDataCache();
    clearStoryCache();

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('stories/index.json')) {
        return { ok: true, json: async () => MOCK_INDEX } as Response;
      }
      if (url.includes('stories/a1.json')) {
        return { ok: true, json: async () => MOCK_A1 } as Response;
      }
      if (url.includes('stories/b1.json')) {
        return { ok: true, json: async () => MOCK_B1 } as Response;
      }
      if (url.includes('vocab.json')) {
        return { ok: true, json: async () => MOCK_VOCAB } as Response;
      }
      return { ok: false, status: 404 } as Response;
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearDataCache();
    clearStoryCache();
  });

  it('loads sharded stories lazily, toggles Interlinear glossing & Save to Flashcards, and reveals EN translation', async () => {
    render(
      <MemoryRouter>
        <AppStateProvider>
          <StoriesPage />
        </AppStateProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: 'Kaffee um sieben' })).toBeInTheDocument();

    // Wait for lazy sharded a1.json story body to finish loading; EN paragraph translation hidden by default
    const showEnBtn = await screen.findByRole('button', { name: /Show Paragraph EN/i });
    expect(screen.queryByText('Good morning, Lukas! I would like a coffee.')).not.toBeInTheDocument();
    fireEvent.click(showEnBtn);
    expect(screen.getByText('Good morning, Lukas! I would like a coffee.')).toBeInTheDocument();

    // Switch Word Gloss to Interlinear and verify stacked gloss + Hide Interlinear toggle + word popover
    fireEvent.click(screen.getByRole('button', { name: 'Interlinear' }));
    expect(await screen.findByText('morning')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Hide Interlinear' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Kaffee\. coffee/i }));
    const popover = await screen.findByRole('region', { name: /Word lookup popover/i }).catch(() =>
      screen.getByLabelText('Word lookup popover'),
    );
    expect(popover).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Save to Flashcards/i }));
    expect(screen.getByText(/Saved "Kaffee" to Starred Flashcards/i)).toBeInTheDocument();

    // A1 tier displays Play Next and Auto-Advance
    expect(screen.getByRole('button', { name: /Play Next/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/Auto-Advance/i)).toBeInTheDocument();

    // Comprehension Quiz works inside reader
    fireEvent.click(screen.getByRole('button', { name: /Comprehension Quiz \(3 questions\)/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Einen Kaffee' }));
    expect(screen.getByText(/Correct!/i)).toBeInTheDocument();

    // Switching level dropdown to B1 loads b1.json and displays Play Paragraph
    fireEvent.change(screen.getByLabelText('Level'), { target: { value: 'B1' } });
    expect(await screen.findByRole('button', { name: /Play Paragraph/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Im Nachtzug', level: 2 })).toBeInTheDocument();
  });

  it('opens Custom Story (BYOK) modal and Upload Book modal with Source Language selector', async () => {
    render(
      <MemoryRouter>
        <AppStateProvider>
          <StoriesPage />
        </AppStateProvider>
      </MemoryRouter>,
    );

    await screen.findByRole('heading', { name: 'Kaffee um sieben' });
    fireEvent.click(screen.getByRole('button', { name: /\+ Add Story/i }));
    fireEvent.click(screen.getByRole('menuitem', { name: /Generate Custom Story \(BYOK\)/i }));

    expect(await screen.findByText(/Gemini BYOK API key required/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Add Gemini Key in Settings/i })).toHaveAttribute(
      'href',
      '/settings',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    fireEvent.click(screen.getByRole('button', { name: /\+ Add Story/i }));
    fireEvent.click(screen.getByRole('menuitem', { name: /Upload EPUB \/ PDF \/ TXT/i }));
    const langSelect = await screen.findByLabelText(/Source Language/i);
    expect(langSelect).toHaveValue('de');
    fireEvent.change(langSelect, { target: { value: 'en' } });
    expect(screen.getByText(/BYOK Gemini Key needed for on-demand English/i)).toBeInTheDocument();
  });
});
