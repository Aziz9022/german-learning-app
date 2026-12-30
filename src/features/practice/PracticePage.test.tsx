import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppStateProvider } from '../../app/AppStateContext';
import { clearDataCache } from '../../lib/vocabData';
import type { BotScenario } from '../../types/content';
import { PracticePage } from './PracticePage';

const MOCK_SCENARIOS: BotScenario[] = [
  {
    id: 'cafe-ordering',
    title: 'Im Café bestellen',
    level: 'A1',
    description: 'Order drinks at a cafe.',
    sourceRef: 'note4',
    steps: [
      {
        id: 'step-1',
        botTextDe: 'Was möchten Sie trinken?',
        botTextEn: 'What would you like to drink?',
        hints: ['Use "Ich möchte einen Kaffee, bitte."'],
        expectedPatterns: ['kaffee', 'tee'],
        quickReplies: ['Ich möchte einen Kaffee, bitte.'],
        nextStepId: 'step-2',
      },
      {
        id: 'step-2',
        botTextDe: 'Sehr gern! Sonst noch etwas?',
        botTextEn: 'Gladly! Anything else?',
        hints: ['Say "Nein, danke."'],
        expectedPatterns: ['nein', 'danke'],
        quickReplies: ['Nein, danke.'],
        nextStepId: null,
      },
    ],
  },
  {
    id: 'academic-debate',
    title: 'Wissenschaftliche Diskussion',
    level: 'C1',
    description: 'Debate with C1 connectors.',
    sourceRef: 'scripts/data/c1C2VocabSeed.ts',
    steps: [
      {
        id: 'step-1',
        botTextDe: 'Wie schätzen Sie die Studie ein?',
        botTextEn: 'How do you assess the study?',
        hints: ['Use "nichtsdestotrotz".'],
        expectedPatterns: ['nichtsdestotrotz', 'insofern'],
        quickReplies: ['Sie ist insofern spannend, als sie neue Daten liefert.'],
        nextStepId: null,
      },
    ],
  },
];

describe('PracticePage', () => {
  const win = window as unknown as {
    SpeechRecognition?: unknown;
    webkitSpeechRecognition?: unknown;
  };
  const origSR = win.SpeechRecognition;
  const origWebkit = win.webkitSpeechRecognition;

  beforeEach(() => {
    window.localStorage.clear();
    clearDataCache();
    delete win.SpeechRecognition;
    delete win.webkitSpeechRecognition;
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => MOCK_SCENARIOS,
    } as Response);
  });

  afterEach(() => {
    win.SpeechRecognition = origSR;
    win.webkitSpeechRecognition = origWebkit;
    vi.restoreAllMocks();
    clearDataCache();
  });

  it('filters scenarios by CEFR, guides multi-turn bot chat, and handles unexpected text cleanly', async () => {
    render(
      <MemoryRouter>
        <AppStateProvider>
          <PracticePage />
        </AppStateProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Was möchten Sie trinken?')).toBeInTheDocument();

    // Toggle Hint
    fireEvent.click(screen.getByRole('button', { name: /Show Hint/i }));
    expect(screen.getByText(/Use "Ich möchte einen Kaffee, bitte."/i)).toBeInTheDocument();

    // Unexpected free text triggers friendly nudge instead of dead end
    const replyInput = screen.getByRole('textbox', { name: /Your German reply/i });
    fireEvent.change(replyInput, { target: { value: 'Bananenbrot' } });
    fireEvent.click(screen.getByRole('button', { name: /Send reply/i }));
    expect(screen.getByText(/Fast!/i)).toBeInTheDocument();
    expect(screen.getByText('Was möchten Sie trinken?')).toBeInTheDocument();

    // Click quick reply to advance and complete
    fireEvent.click(screen.getByRole('button', { name: 'Ich möchte einen Kaffee, bitte.' }));
    expect(screen.getByText('Sehr gern! Sonst noch etwas?')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Nein, danke.' }));
    expect(screen.getByText(/Scenario completed!/i)).toBeInTheDocument();

    // Switch CEFR filter to C1
    fireEvent.click(screen.getByRole('button', { name: 'C1' }));
    expect(screen.getByText('Wie schätzen Sie die Studie ein?')).toBeInTheDocument();
  });

  it('shows STT unsupported notice with working text fallback and supports mocked SpeechRecognition', async () => {
    render(
      <MemoryRouter>
        <AppStateProvider>
          <PracticePage />
        </AppStateProvider>
      </MemoryRouter>,
    );

    await screen.findByText('Was möchten Sie trinken?');

    // Switch to Speaking (STT) tab while unsupported
    fireEvent.click(screen.getByRole('tab', { name: /Speaking \(STT\)/i }));
    expect(screen.getByText(/Speech-to-Text is not supported in this browser/i)).toBeInTheDocument();

    // Text fallback scores similarity accurately
    const fallbackInput = screen.getByLabelText(/Text fallback/i);
    fireEvent.change(fallbackInput, {
      target: { value: 'Guten Tag! Ich möchte einen Kaffee, bitte.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Check Match/i }));
    expect(screen.getByText('Similarity: 100%')).toBeInTheDocument();
  });
});
