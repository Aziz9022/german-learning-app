import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppStateProvider } from '../../app/AppStateContext';
import { STORAGE_KEY, saveGeminiApiKey } from '../../lib/storage';
import { clearDataCache } from '../../lib/vocabData';
import type { BotScenario } from '../../types/content';
import { PracticePage } from './PracticePage';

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
        id: 'step-1',
        botTextDe: 'Was möchten Sie trinken?',
        botTextEn: 'What would you like to drink?',
        hints: ['Use "Ich möchte einen Kaffee, bitte."'],
        expectedPatterns: ['kaffee', 'tee'],
        quickReplies: ['Ich möchte einen Kaffee, bitte.'],
        keyPhrases: [{ phraseDe: 'Ich möchte ...', meaningEn: 'I would like ...' }],
        nextStepId: 'step-2',
      },
      {
        id: 'step-2',
        botTextDe: 'Sehr gern! Sonst noch etwas?',
        botTextEn: 'Gladly! Anything else?',
        hints: ['Say "Nein, danke."'],
        expectedPatterns: ['nein', 'danke'],
        quickReplies: ['Nein, danke.'],
        keyPhrases: [{ phraseDe: 'Nein, danke.', meaningEn: 'No, thanks.' }],
        nextStepId: null,
      },
    ],
  },
  {
    id: 'academic-debate',
    title: 'Wissenschaftliche Diskussion',
    level: 'C1',
    domain: 'Academic & Debate',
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
        keyPhrases: [{ phraseDe: 'insofern, als', meaningEn: 'insofar as' }],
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

  it('hides English translations by default, renders key phrases, filters by domain/CEFR, and shows Session Vocab Learned', async () => {
    render(
      <MemoryRouter>
        <AppStateProvider>
          <PracticePage />
        </AppStateProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Was möchten Sie trinken?')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Local ·/i })).toHaveAttribute('href', '/settings');

    // English translation hidden by default, revealed via per-message toggle
    expect(screen.queryByText('What would you like to drink?')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Show Translation/i }));
    expect(screen.getByText('What would you like to drink?')).toBeInTheDocument();

    // Click Key Phrase badge to reveal its English meaning
    fireEvent.click(screen.getByRole('button', { name: /Key Phrase: Ich möchte \.\.\./i }));
    expect(screen.getByText(/I would like \.\.\./i)).toBeInTheDocument();

    // Toggle Hint
    fireEvent.click(screen.getByRole('button', { name: /Show Hint/i }));
    expect(screen.getByText(/Use "Ich möchte einen Kaffee, bitte."/i)).toBeInTheDocument();

    // Unexpected free text triggers friendly nudge instead of dead end
    const replyInput = screen.getByRole('textbox', { name: /Your German reply/i });
    fireEvent.change(replyInput, { target: { value: 'Bananenbrot' } });
    fireEvent.click(screen.getByRole('button', { name: /Send reply/i }));
    expect(screen.getByText(/Fast!/i)).toBeInTheDocument();

    // Complete turns
    fireEvent.click(screen.getByRole('button', { name: 'Ich möchte einen Kaffee, bitte.' }));
    expect(screen.getByText('Sehr gern! Sonst noch etwas?')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Nein, danke.' }));
    expect(screen.getByText(/Scenario completed!/i)).toBeInTheDocument();

    // Scenario marked completed in storage
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}');
    expect(saved.completedLessons).toContain('cafe-ordering');

    // Expand collapsible Session Vocab Learned summary
    fireEvent.click(screen.getByRole('button', { name: /Session Vocab Learned \(2\)/i }));
    expect(screen.getByText(/No, thanks\./i)).toBeInTheDocument();

    // Hide Scenarios toggle removes sidebar cleanly and restores it
    expect(screen.getByRole('complementary', { name: /Scenario list/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Hide Scenarios/i }));
    expect(screen.queryByRole('complementary', { name: /Scenario list/i })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Show Scenarios/i }));
    expect(screen.getByRole('complementary', { name: /Scenario list/i })).toBeInTheDocument();

    // Open collapsed filters and filter by Domain Track + C1
    fireEvent.click(screen.getByRole('button', { name: /Track & Level Filters/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Academic & Debate' }));
    fireEvent.click(screen.getByRole('button', { name: 'C1' }));
    expect(screen.getByText('Wie schätzen Sie die Studie ein?')).toBeInTheDocument();
  });

  it('shows STT unsupported notice with working text fallback', async () => {
    render(
      <MemoryRouter>
        <AppStateProvider>
          <PracticePage />
        </AppStateProvider>
      </MemoryRouter>,
    );

    await screen.findByText('Was möchten Sie trinken?');

    fireEvent.click(screen.getByRole('tab', { name: /Speaking \(STT\)/i }));
    expect(screen.getByText(/Speech-to-Text is not supported in this browser/i)).toBeInTheDocument();

    const fallbackInput = screen.getByLabelText(/Text fallback/i);
    fireEvent.change(fallbackInput, {
      target: { value: 'Guten Tag! Ich möchte einen Kaffee, bitte.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Check Match/i }));
    expect(screen.getByText('Similarity: 100%')).toBeInTheDocument();
  });

  it('shows no-key fallback on Live AI Tutor (BYOK) tab and switches back to Preset Bot', async () => {
    render(
      <MemoryRouter>
        <AppStateProvider>
          <PracticePage />
        </AppStateProvider>
      </MemoryRouter>,
    );

    await screen.findByText('Was möchten Sie trinken?');
    fireEvent.click(screen.getByRole('tab', { name: /Live AI Tutor \(BYOK\)/i }));

    expect(screen.getByText('Live AI German Tutor (Optional BYOK)')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Add Gemini Key in Settings/i })).toHaveAttribute(
      'href',
      '/settings',
    );

    fireEvent.click(screen.getByRole('button', { name: /Use Zero-Key Preset Bot Instead/i }));
    expect(await screen.findByText('Was möchten Sie trinken?')).toBeInTheDocument();
  });

  it('runs BYOK turn-based AI Tutor chat with hidden translation, Coach Tip, and Summarize & Save Vocab', async () => {
    saveGeminiApiKey('test-gemini-byok-key');
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('generativelanguage.googleapis.com')) {
        const bodyStr = typeof init?.body === 'string' ? init.body : '';
        const isSummary = url.includes('generateContent') && bodyStr.includes('Summarize');
        const payloadText = isSummary
          ? JSON.stringify({
              summaryEn: 'Practiced polite ordering in a café.',
              vocab: [{ phraseDe: 'die Rechnung', meaningEn: 'the bill' }],
            })
          : JSON.stringify({
              replyDe: 'Sehr gerne! Möchten Sie noch ein Stück Kuchen dazu?',
              replyEn: 'With pleasure! Would you like a piece of cake with that?',
              coachTip: 'Super! "einen Kaffee" is correctly in accusative.',
              newVocab: [{ phraseDe: 'ein Stück Kuchen', meaningEn: 'a piece of cake' }],
            });
        return {
          ok: true,
          json: async () => ({
            candidates: [{ content: { parts: [{ text: payloadText }] } }],
          }),
        } as Response;
      }
      if (url.includes('vocab.json')) {
        return { ok: true, json: async () => [] } as Response;
      }
      return { ok: true, json: async () => MOCK_SCENARIOS } as Response;
    });

    render(
      <MemoryRouter>
        <AppStateProvider>
          <PracticePage />
        </AppStateProvider>
      </MemoryRouter>,
    );

    await screen.findByText('Was möchten Sie trinken?');
    fireEvent.click(screen.getByRole('tab', { name: /Live AI Tutor \(BYOK\)/i }));

    const input = screen.getByLabelText('Message AI German Tutor');
    fireEvent.change(input, { target: { value: 'Ich möchte einen Kaffee, bitte.' } });
    fireEvent.click(screen.getByRole('button', { name: /^Send$/i }));

    expect(
      await screen.findByText('Sehr gerne! Möchten Sie noch ein Stück Kuchen dazu?'),
    ).toBeInTheDocument();

    // Translation hidden by default
    expect(
      screen.queryByText('With pleasure! Would you like a piece of cake with that?'),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Show Translation/i }));
    expect(
      screen.getByText('With pleasure! Would you like a piece of cake with that?'),
    ).toBeInTheDocument();

    // Coach Tip collapsed by default
    expect(
      screen.queryByText('Super! "einen Kaffee" is correctly in accusative.'),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Coach Tip/i }));
    expect(
      screen.getByText('Super! "einen Kaffee" is correctly in accusative.'),
    ).toBeInTheDocument();

    // Summarize & Save Vocab
    fireEvent.click(screen.getByRole('button', { name: /Summarize & Save Vocab/i }));
    expect(
      await screen.findByText('Practiced polite ordering in a café.'),
    ).toBeInTheDocument();
    expect(screen.getByText('die Rechnung')).toBeInTheDocument();
    const lookupLinks = screen.getAllByRole('link', { name: /Lookup/i });
    expect(lookupLinks.some((a) => a.getAttribute('href') === '/dictionary?q=die%20Rechnung')).toBe(
      true,
    );
    expect(
      lookupLinks.some((a) => a.getAttribute('href') === '/dictionary?q=ein%20St%C3%BCck%20Kuchen'),
    ).toBe(true);
  });
});
