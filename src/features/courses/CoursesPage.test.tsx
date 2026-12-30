import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppStateProvider } from '../../app/AppStateContext';
import { STORAGE_KEY } from '../../lib/storage';
import { clearDataCache } from '../../lib/vocabData';
import type {
  BotScenario,
  CourseTrack,
  GrammarUnit,
  QuizItem,
  VocabItem,
} from '../../types/content';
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
];

const MOCK_UNITS: GrammarUnit[] = [
  {
    id: 'grammar-a1-articles',
    cefr: 'A1',
    order: 1,
    title: 'Definite Articles (der, die, das)',
    summary: 'Gender-matched German articles.',
    ruleExplanation: 'Every German noun has a grammatical gender.',
    formulaRows: [{ label: 'Masculine', pattern: 'der + Noun', example: 'der Tisch' }],
    examples: [{ de: 'Der Tisch ist groß.', en: 'The table is big.' }],
    keyVocabulary: [{ word: 'Tisch', gloss: 'table', article: 'der' }],
    quickChecks: [
      {
        id: 'qc-1',
        prompt: 'Article for "Tisch"?',
        options: ['der', 'die'],
        answer: 'der',
        explanation: 'Tisch is masculine.',
      },
    ],
  },
];

const MOCK_VOCAB: VocabItem[] = [
  {
    id: 'n-tisch',
    german: 'Tisch',
    article: 'der',
    gender: 'masculine',
    type: 'noun',
    cefr: 'A1',
    english: 'table',
    exampleDe: 'Der Tisch ist braun.',
    exampleEn: 'The table is brown.',
    category: 'Things',
    tags: ['things'],
    source: 'notes2',
  },
];

const MOCK_SCENARIOS: BotScenario[] = [
  {
    id: 'cafe-ordering',
    title: 'Im Café bestellen',
    level: 'A1',
    domain: 'Daily Life & Travel',
    description: 'Order drinks at a cafe.',
    sourceRef: 'note4',
    steps: [
      {
        id: 's1',
        botTextDe: 'Was möchten Sie trinken?',
        botTextEn: 'What would you like to drink?',
        hints: ['Say Kaffee'],
        expectedPatterns: ['kaffee'],
        quickReplies: ['Einen Kaffee, bitte.'],
        keyPhrases: [{ phraseDe: 'Einen Kaffee, bitte.', meaningEn: 'A coffee, please.' }],
        nextStepId: null,
      },
    ],
  },
];

const MOCK_QUIZZES: QuizItem[] = [
  {
    id: 'q1',
    type: 'article',
    cefr: 'A1',
    prompt: 'Haus',
    options: ['der', 'die', 'das'],
    answer: 'das',
    explanation: 'das Haus',
    sourceRef: 'notes2',
  },
];

describe('CoursesPage inline CoursePlayer', () => {
  beforeEach(() => {
    window.localStorage.clear();
    clearDataCache();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('courses.json')) return { ok: true, json: async () => MOCK_COURSES } as Response;
      if (url.includes('grammarUnits.json')) return { ok: true, json: async () => MOCK_UNITS } as Response;
      if (url.includes('vocab.json')) return { ok: true, json: async () => MOCK_VOCAB } as Response;
      if (url.includes('botScenarios.json')) return { ok: true, json: async () => MOCK_SCENARIOS } as Response;
      if (url.includes('quizzes.json')) return { ok: true, json: async () => MOCK_QUIZZES } as Response;
      return { ok: false, status: 404 } as Response;
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearDataCache();
  });

  it('opens an inline 4-step CoursePlayer without leaving /courses and records progress', async () => {
    render(
      <MemoryRouter>
        <AppStateProvider>
          <CoursesPage />
        </AppStateProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('A1 Foundation Track')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Open Course Module/i }));

    // Step 1: Learn inline
    expect(await screen.findByText(/Every German noun has a grammatical gender/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Open full Grammar Lab/i })).toHaveAttribute(
      'href',
      '/grammar?unit=grammar-a1-articles',
    );
    fireEvent.click(screen.getByRole('button', { name: /Mark Learn Done & Next: Vocab Sprint/i }));

    // Step 2: Vocab Sprint inline flip card
    expect(await screen.findByText(/Inline Vocab Sprint/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Flip Card/i }));
    expect(screen.getByText('table')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Complete Vocab & Next: Role-Play/i }));

    // Step 3: Role-Play inline chat (translation hidden by default)
    expect(await screen.findByText('Was möchten Sie trinken?')).toBeInTheDocument();
    expect(screen.queryByText('What would you like to drink?')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Einen Kaffee, bitte.' }));
    expect(screen.getByText(/Role-Play complete!/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Continue to Checkpoint Quiz/i }));

    // Step 4: Checkpoint Quiz
    expect(await screen.findByText(/Module Checkpoint Quiz/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'der' }));
    fireEvent.click(screen.getByRole('button', { name: /Next Question/i }));
    fireEvent.click(screen.getByRole('button', { name: 'das' }));
    fireEvent.click(screen.getByRole('button', { name: /Finish Checkpoint/i }));

    expect(screen.getByText(/Checkpoint Complete!/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Finish Track & Return to Modules/i }));

    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}');
    expect(saved.completedLessons).toContain('grammar-a1-articles');
    expect(saved.completedLessons).toContain('course-step:mod-a1-1:vocab');
    expect(saved.completedLessons).toContain('cafe-ordering');
    expect(saved.completedLessons).toContain('course-step:mod-a1-1:quiz');
  });
});
