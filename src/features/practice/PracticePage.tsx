import {
  CheckCircle2,
  Languages,
  Lightbulb,
  MessageSquare,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useAppState } from '../../app/AppStateContext';
import { CEFR_LEVELS, getCefrBadgeClasses, type CefrFilter } from '../../lib/cefrStyle';
import { calculateSpeechSimilarity, evaluateBotReply } from '../../lib/practiceHelpers';
import { createGermanRecognizer, isSttSupported, type GermanRecognizerHandle } from '../../lib/stt';
import { speakGerman } from '../../lib/tts';
import { loadBotScenarios } from '../../lib/vocabData';
import type { BotScenario, CefrLevel } from '../../types/content';

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user' | 'hint';
  textDe: string;
  textEn?: string;
}

interface SpeakingPrompt {
  id: string;
  cefr: CefrLevel;
  de: string;
  en: string;
}

const SPEAKING_PROMPTS: SpeakingPrompt[] = [
  {
    id: 'sp-a1-1',
    cefr: 'A1',
    de: 'Guten Tag! Ich möchte einen Kaffee, bitte.',
    en: 'Good day! I would like a coffee, please.',
  },
  {
    id: 'sp-a1-2',
    cefr: 'A1',
    de: 'Wie heißt du und woher kommst du?',
    en: 'What is your name and where are you from?',
  },
  {
    id: 'sp-a2-1',
    cefr: 'A2',
    de: 'Eine Fahrkarte nach München, hin und zurück bitte.',
    en: 'A ticket to Munich, round trip please.',
  },
  {
    id: 'sp-b1-1',
    cefr: 'B1',
    de: 'Die Wohnung gefällt mir gut, weil sie hell und ruhig ist.',
    en: 'I like the apartment a lot because it is bright and quiet.',
  },
  {
    id: 'sp-b2-1',
    cefr: 'B2',
    de: 'Ich arbeite sehr strukturiert und kommuniziere offen im Team.',
    en: 'I work in a very structured way and communicate openly in the team.',
  },
  {
    id: 'sp-c1-1',
    cefr: 'C1',
    de: 'Die neue Studie stellt bisherige Annahmen grundlegend in Frage.',
    en: 'The new study fundamentally calls previous assumptions into question.',
  },
  {
    id: 'sp-c2-1',
    cefr: 'C2',
    de: 'Hätte man die Machbarkeit früher geprüft, wären Mehrkosten vermeidbar gewesen.',
    en: 'Had feasibility been examined earlier, extra costs would have been avoidable.',
  },
];

export function PracticePage() {
  const { state } = useAppState();
  const [activeTab, setActiveTab] = useState<'bot' | 'stt'>('bot');

  // Bot state
  const [scenarios, setScenarios] = useState<BotScenario[]>([]);
  const [botStatus, setBotStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [botError, setBotError] = useState<string | null>(null);
  const [cefrFilter, setCefrFilter] = useState<CefrFilter>('all');
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>('');
  const [currentStepId, setCurrentStepId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [userInput, setUserInput] = useState('');
  const [showTranslations, setShowTranslations] = useState(true);
  const [hintRevealed, setHintRevealed] = useState(false);

  // STT state
  const [sttCefr, setSttCefr] = useState<CefrFilter>('all');
  const [promptIdx, setPromptIdx] = useState(0);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [sttNotice, setSttNotice] = useState<string | null>(null);
  const [micDenied, setMicDenied] = useState(false);
  const [fallbackInput, setFallbackInput] = useState('');
  const recognizerRef = useRef<GermanRecognizerHandle | null>(null);

  const sttSupported = isSttSupported();

  const fetchScenarios = useCallback(() => {
    setBotStatus('loading');
    setBotError(null);
    loadBotScenarios()
      .then((data) => {
        setScenarios(data);
        setBotStatus('ready');
      })
      .catch((err: unknown) => {
        setBotError(err instanceof Error ? err.message : 'Unable to load scenarios.');
        setBotStatus('error');
      });
  }, []);

  useEffect(() => {
    fetchScenarios();
    return () => {
      recognizerRef.current?.abort();
    };
  }, [fetchScenarios]);

  const filteredScenarios = useMemo(
    () =>
      cefrFilter === 'all'
        ? scenarios
        : scenarios.filter((s) => s.level === cefrFilter),
    [scenarios, cefrFilter],
  );

  const activeScenario = useMemo(() => {
    if (selectedScenarioId) {
      const found = filteredScenarios.find((s) => s.id === selectedScenarioId);
      if (found) return found;
    }
    return filteredScenarios[0] ?? null;
  }, [filteredScenarios, selectedScenarioId]);

  const startScenario = useCallback((scenario: BotScenario | null) => {
    if (!scenario || scenario.steps.length === 0) {
      setMessages([]);
      setCurrentStepId(null);
      return;
    }
    const first = scenario.steps[0];
    setCurrentStepId(first.id);
    setMessages([
      {
        id: `bot-${first.id}-${Date.now()}`,
        sender: 'bot',
        textDe: first.botTextDe,
        textEn: first.botTextEn,
      },
    ]);
    setUserInput('');
    setHintRevealed(false);
  }, []);

  useEffect(() => {
    if (botStatus === 'ready') {
      startScenario(activeScenario);
    }
  }, [botStatus, activeScenario, startScenario]);

  const currentStep = useMemo(() => {
    if (!activeScenario || !currentStepId) return null;
    return activeScenario.steps.find((s) => s.id === currentStepId) ?? null;
  }, [activeScenario, currentStepId]);

  const isScenarioComplete = Boolean(activeScenario && currentStepId === null && messages.length > 0);

  const handleSendReply = (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || !activeScenario || !currentStep) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      textDe: trimmed,
    };

    const evaluation = evaluateBotReply(trimmed, currentStep.expectedPatterns);

    if (!evaluation.matched) {
      const hintMsg: ChatMessage = {
        id: `hint-${Date.now() + 1}`,
        sender: 'hint',
        textDe: `Fast! ${currentStep.hints[0] ?? 'Try using one of the suggested phrases below.'}`,
        textEn: `Suggested replies: ${currentStep.quickReplies.join(' · ')}`,
      };
      setMessages((prev) => [...prev, userMsg, hintMsg]);
      setUserInput('');
      setHintRevealed(true);
      return;
    }

    if (!currentStep.nextStepId) {
      const doneMsg: ChatMessage = {
        id: `bot-done-${Date.now() + 1}`,
        sender: 'bot',
        textDe: 'Ausgezeichnet! Du hast dieses Szenario erfolgreich abgeschlossen.',
        textEn: 'Excellent! You have successfully completed this scenario.',
      };
      setMessages((prev) => [...prev, userMsg, doneMsg]);
      setCurrentStepId(null);
      setUserInput('');
      setHintRevealed(false);
      return;
    }

    const nextStep = activeScenario.steps.find((s) => s.id === currentStep.nextStepId);
    if (!nextStep) {
      setMessages((prev) => [...prev, userMsg]);
      setCurrentStepId(null);
      setUserInput('');
      return;
    }

    const botMsg: ChatMessage = {
      id: `bot-${nextStep.id}-${Date.now() + 1}`,
      sender: 'bot',
      textDe: nextStep.botTextDe,
      textEn: nextStep.botTextEn,
    };
    setMessages((prev) => [...prev, userMsg, botMsg]);
    setCurrentStepId(nextStep.id);
    setUserInput('');
    setHintRevealed(false);
  };

  const handleBotFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    handleSendReply(userInput);
  };

  // STT prompts
  const filteredPrompts = useMemo(
    () =>
      sttCefr === 'all'
        ? SPEAKING_PROMPTS
        : SPEAKING_PROMPTS.filter((p) => p.cefr === sttCefr),
    [sttCefr],
  );

  const activePrompt =
    filteredPrompts[promptIdx % Math.max(1, filteredPrompts.length)] ?? SPEAKING_PROMPTS[0];

  const activeSpokenText = transcript || fallbackInput;
  const similarity = useMemo(
    () =>
      activeSpokenText.trim()
        ? calculateSpeechSimilarity(activeSpokenText, activePrompt.de)
        : null,
    [activeSpokenText, activePrompt.de],
  );

  const handleToggleListening = () => {
    if (listening) {
      recognizerRef.current?.stop();
      setListening(false);
      return;
    }

    setSttNotice(null);
    setTranscript('');

    const handle = createGermanRecognizer({
      onTranscript: (text) => {
        setTranscript(text);
      },
      onError: (msg, denied) => {
        setSttNotice(msg);
        if (denied) setMicDenied(true);
        setListening(false);
      },
      onEnd: () => {
        setListening(false);
      },
    });

    if (!handle) {
      setSttNotice('SpeechRecognition is not available in this browser.');
      return;
    }

    recognizerRef.current = handle;
    try {
      handle.start();
      setListening(true);
    } catch {
      setSttNotice('Could not start microphone capture. Please use the text fallback.');
      setListening(false);
    }
  };

  const handleFallbackCheck = (e: FormEvent) => {
    e.preventDefault();
    if (!fallbackInput.trim()) return;
    setTranscript(fallbackInput.trim());
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Speaking &amp; Guided Tutor Bot
          </h1>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
            Zero-key preset German dialogues (A1–C2) and local browser pronunciation practice.
          </p>
        </div>

        <div role="tablist" aria-label="Practice modes" className="flex gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'bot'}
            onClick={() => setActiveTab('bot')}
            className={[
              'inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors',
              activeTab === 'bot'
                ? 'bg-indigo-600 text-white'
                : 'border border-stone-200 bg-white text-slate-700 hover:bg-stone-50 dark:border-slate-700 dark:bg-[#1E293B] dark:text-slate-200',
            ].join(' ')}
          >
            <MessageSquare className="h-4 w-4" aria-hidden="true" />
            Tutor Bot
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'stt'}
            onClick={() => setActiveTab('stt')}
            className={[
              'inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors',
              activeTab === 'stt'
                ? 'bg-indigo-600 text-white'
                : 'border border-stone-200 bg-white text-slate-700 hover:bg-stone-50 dark:border-slate-700 dark:bg-[#1E293B] dark:text-slate-200',
            ].join(' ')}
          >
            <Mic className="h-4 w-4" aria-hidden="true" />
            Speaking (STT)
          </button>
        </div>
      </header>

      {/* ==================== TUTOR BOT TAB ==================== */}
      {activeTab === 'bot' && (
        <div className="space-y-4">
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-xs dark:border-slate-700 dark:bg-[#1E293B]">
            <div role="group" aria-label="Scenario CEFR filters" className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                Level:
              </span>
              <button
                type="button"
                onClick={() => setCefrFilter('all')}
                aria-pressed={cefrFilter === 'all'}
                className={[
                  'rounded-lg px-2.5 py-1 text-xs font-semibold',
                  cefrFilter === 'all'
                    ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900'
                    : 'bg-stone-100 text-slate-700 hover:bg-stone-200 dark:bg-slate-800 dark:text-slate-300',
                ].join(' ')}
              >
                All
              </button>
              {CEFR_LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setCefrFilter(lvl)}
                  aria-pressed={cefrFilter === lvl}
                  className={[
                    'rounded-lg px-2.5 py-1 text-xs font-semibold',
                    cefrFilter === lvl
                      ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900'
                      : 'bg-stone-100 text-slate-700 hover:bg-stone-200 dark:bg-slate-800 dark:text-slate-300',
                  ].join(' ')}
                >
                  {lvl}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowTranslations((t) => !t)}
              aria-pressed={showTranslations}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-stone-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
            >
              <Languages className="h-3.5 w-3.5" aria-hidden="true" />
              {showTranslations ? 'Hide English' : 'Show English'}
            </button>
          </section>

          {botStatus === 'loading' && (
            <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-slate-600 dark:border-slate-700 dark:bg-[#1E293B] dark:text-slate-300">
              Loading tutor scenarios...
            </div>
          )}

          {botStatus === 'error' && (
            <div
              role="alert"
              className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center dark:border-rose-900/60 dark:bg-rose-950/30"
            >
              <p className="text-sm font-semibold text-rose-900 dark:text-rose-200">
                {botError ?? 'Could not load scenarios.'}
              </p>
              <button
                type="button"
                onClick={fetchScenarios}
                className="mt-3 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Retry
              </button>
            </div>
          )}

          {botStatus === 'ready' && filteredScenarios.length === 0 && (
            <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center dark:border-slate-700 dark:bg-[#1E293B]">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                No tutor scenarios match level {cefrFilter}.
              </p>
              <button
                type="button"
                onClick={() => setCefrFilter('all')}
                className="mt-3 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
              >
                Show All Levels
              </button>
            </div>
          )}

          {botStatus === 'ready' && filteredScenarios.length > 0 && activeScenario && (
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Scenario Picker */}
              <aside aria-label="Scenario list" className="space-y-2 lg:col-span-4">
                {filteredScenarios.map((sc) => {
                  const selected = sc.id === activeScenario.id;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => setSelectedScenarioId(sc.id)}
                      className={[
                        'w-full rounded-xl border p-3.5 text-left transition-colors',
                        selected
                          ? 'border-indigo-500 bg-indigo-50/70 dark:border-indigo-400 dark:bg-indigo-950/50'
                          : 'border-stone-200 bg-white hover:bg-stone-50 dark:border-slate-700 dark:bg-[#1E293B] dark:hover:bg-slate-800',
                      ].join(' ')}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          {sc.title}
                        </span>
                        <span
                          className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${getCefrBadgeClasses(sc.level)}`}
                        >
                          {sc.level}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                        {sc.description}
                      </p>
                    </button>
                  );
                })}
              </aside>

              {/* Chat Thread */}
              <section className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-xs dark:border-slate-700 dark:bg-[#1E293B] lg:col-span-8">
                <div>
                  <div className="mb-4 flex items-center justify-between border-b border-stone-200 pb-3 dark:border-slate-700">
                    <div>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${getCefrBadgeClasses(activeScenario.level)}`}
                      >
                        {activeScenario.level}
                      </span>
                      <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                        {activeScenario.title}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => startScenario(activeScenario)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-stone-50 dark:border-slate-600 dark:text-slate-200"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Restart
                    </button>
                  </div>

                  <div className="space-y-3" aria-live="polite">
                    {messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={[
                          'flex',
                          msg.sender === 'user' ? 'justify-end' : 'justify-start',
                        ].join(' ')}
                      >
                        <div
                          className={[
                            'max-w-[85%] rounded-2xl px-4 py-3 text-sm',
                            msg.sender === 'user'
                              ? 'bg-indigo-600 text-white'
                              : msg.sender === 'hint'
                                ? 'border border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200'
                                : 'border border-stone-200 bg-stone-50 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100',
                          ].join(' ')}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-medium leading-relaxed">{msg.textDe}</p>
                            {msg.sender === 'bot' && (
                              <button
                                type="button"
                                aria-label={`Speak bot message: ${msg.textDe}`}
                                onClick={() => speakGerman(msg.textDe, state.settings)}
                                className="shrink-0 rounded-lg p-1 text-slate-500 hover:bg-stone-200 hover:text-indigo-700 dark:text-slate-300 dark:hover:bg-slate-700"
                              >
                                <Volume2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                          {showTranslations && msg.textEn && (
                            <p className="mt-1 text-xs opacity-75">{msg.textEn}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Active Step Controls */}
                <div className="mt-5 border-t border-stone-200 pt-4 dark:border-slate-700">
                  {isScenarioComplete ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-emerald-50 p-3.5 text-sm text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                      <span className="inline-flex items-center gap-2 font-semibold">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Scenario completed!
                      </span>
                      <button
                        type="button"
                        onClick={() => startScenario(activeScenario)}
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        Practice Again
                      </button>
                    </div>
                  ) : currentStep ? (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setHintRevealed((h) => !h)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 hover:underline dark:text-amber-300"
                        >
                          <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                          {hintRevealed ? 'Hide Hint' : 'Show Hint'}
                        </button>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          Click a quick reply or type your own German response
                        </span>
                      </div>

                      {hintRevealed && (
                        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                          {currentStep.hints.map((h, i) => (
                            <p key={i}>{h}</p>
                          ))}
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2">
                        {currentStep.quickReplies.map((qr) => (
                          <button
                            key={qr}
                            type="button"
                            onClick={() => handleSendReply(qr)}
                            className="rounded-xl border border-indigo-200 bg-indigo-50/60 px-3 py-1.5 text-xs font-semibold text-indigo-900 transition-colors hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-200"
                          >
                            {qr}
                          </button>
                        ))}
                      </div>

                      <form onSubmit={handleBotFormSubmit} className="flex gap-2">
                        <input
                          type="text"
                          aria-label="Your German reply"
                          placeholder="Type your German reply..."
                          value={userInput}
                          onChange={(e) => setUserInput(e.target.value)}
                          className="flex-1 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                        />
                        <button
                          type="submit"
                          disabled={!userInput.trim()}
                          aria-label="Send reply"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Send className="h-4 w-4" aria-hidden="true" />
                          Send
                        </button>
                      </form>
                    </div>
                  ) : null}
                </div>
              </section>
            </div>
          )}
        </div>
      )}

      {/* ==================== SPEAKING (STT) TAB ==================== */}
      {activeTab === 'stt' && (
        <section className="mx-auto max-w-2xl space-y-5 rounded-2xl border border-stone-200 bg-white p-6 shadow-xs dark:border-slate-700 dark:bg-[#1E293B]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div role="group" aria-label="Speaking prompt CEFR filters" className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setSttCefr('all');
                  setPromptIdx(0);
                  setTranscript('');
                }}
                aria-pressed={sttCefr === 'all'}
                className={[
                  'rounded-lg px-2.5 py-1 text-xs font-semibold',
                  sttCefr === 'all'
                    ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900'
                    : 'bg-stone-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
                ].join(' ')}
              >
                All
              </button>
              {CEFR_LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => {
                    setSttCefr(lvl);
                    setPromptIdx(0);
                    setTranscript('');
                  }}
                  aria-pressed={sttCefr === lvl}
                  className={[
                    'rounded-lg px-2.5 py-1 text-xs font-semibold',
                    sttCefr === lvl
                      ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900'
                      : 'bg-stone-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
                  ].join(' ')}
                >
                  {lvl}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setPromptIdx((i) => i + 1);
                setTranscript('');
                setFallbackInput('');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-stone-50 dark:border-slate-600 dark:text-slate-200"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Next Prompt
            </button>
          </div>

          <div className="rounded-2xl bg-stone-50 p-5 dark:bg-slate-800/80">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${getCefrBadgeClasses(activePrompt.cefr)}`}
                >
                  {activePrompt.cefr}
                </span>
                <p className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                  {activePrompt.de}
                </p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  {activePrompt.en}
                </p>
              </div>
              <button
                type="button"
                aria-label="Hear target sentence"
                onClick={() => speakGerman(activePrompt.de, state.settings)}
                className="shrink-0 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
              >
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {!sttSupported || micDenied ? (
            <div
              role="status"
              className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200"
            >
              <div className="flex items-start gap-2">
                <MicOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold">
                    {!sttSupported
                      ? 'Speech-to-Text is not supported in this browser.'
                      : 'Microphone access is unavailable.'}
                  </p>
                  <p className="mt-0.5 text-xs">
                    {sttNotice ??
                      'Browsers like Firefox do not expose Web SpeechRecognition. You can use Chrome/Edge for live microphone input or practice typing the German sentence below.'}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleToggleListening}
                className={[
                  'inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition-colors',
                  listening
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-indigo-600 hover:bg-indigo-700',
                ].join(' ')}
              >
                <Mic className="h-4 w-4" aria-hidden="true" />
                {listening ? 'Stop Listening' : 'Start Listening (de-DE)'}
              </button>

              {listening && (
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
                  <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-rose-600" />
                  Listening (de-DE)...
                </span>
              )}
            </div>
          )}

          {sttNotice && sttSupported && !micDenied && (
            <p role="alert" className="text-xs font-medium text-amber-800 dark:text-amber-300">
              {sttNotice}
            </p>
          )}

          {/* Always-available text fallback / manual check */}
          <form onSubmit={handleFallbackCheck} className="space-y-2">
            <label
              htmlFor="stt-fallback-input"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              {sttSupported && !micDenied
                ? 'Or type manually to check accuracy:'
                : 'Text fallback — type the German sentence:'}
            </label>
            <div className="flex gap-2">
              <input
                id="stt-fallback-input"
                type="text"
                value={fallbackInput}
                onChange={(e) => setFallbackInput(e.target.value)}
                placeholder="Type the German phrase..."
                className="flex-1 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
              />
              <button
                type="submit"
                disabled={!fallbackInput.trim()}
                className="rounded-xl border border-stone-300 bg-stone-50 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-stone-100 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
              >
                Check Match
              </button>
            </div>
          </form>

          {activeSpokenText.trim() && similarity && (
            <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 dark:border-slate-700 dark:bg-slate-800">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Captured Text
              </p>
              <p className="mt-1 text-sm font-medium text-slate-900 dark:text-white">
                {activeSpokenText}
              </p>
              <div className="mt-3 flex items-center gap-3">
                <span
                  className={[
                    'rounded-full px-3 py-1 text-xs font-bold',
                    similarity.verdict === 'excellent'
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                      : similarity.verdict === 'good'
                        ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200'
                        : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200',
                  ].join(' ')}
                >
                  Similarity: {similarity.score}%
                </span>
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {similarity.verdict === 'excellent'
                    ? 'Sehr gut!'
                    : similarity.verdict === 'good'
                      ? 'Gut verständlich!'
                      : 'Noch einmal versuchen'}
                </span>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
