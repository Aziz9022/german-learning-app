import {
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Languages,
  Lightbulb,
  MessageSquare,
  Mic,
  MicOff,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAppState } from '../../app/AppStateContext';
import { CollapsibleFilters } from '../../components/ui/CollapsibleFilters';
import { InfoPopover } from '../../components/ui/InfoPopover';
import { getArticleBadgeClasses } from '../../lib/articleStyle';
import { CEFR_LEVELS, getCefrBadgeClasses, type CefrFilter } from '../../lib/cefrStyle';
import { calculateSpeechSimilarity, evaluateBotReply } from '../../lib/practiceHelpers';
import { createGermanRecognizer, isSttSupported, type GermanRecognizerHandle } from '../../lib/stt';
import { getActiveVoiceLabel, speakGerman } from '../../lib/tts';
import { loadBotScenarios } from '../../lib/vocabData';
import type { BotScenario, CefrLevel, DomainTrack, KeyPhraseItem } from '../../types/content';
import { AiTutorPanel } from './AiTutorPanel';

type DomainFilter = 'all' | DomainTrack;

const DOMAIN_OPTIONS: DomainTrack[] = [
  'Daily Life & Travel',
  'Tech & Engineering',
  'Finance & Business',
  'Sports & Fitness',
  'Academic & Debate',
];

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user' | 'hint';
  textDe: string;
  textEn?: string;
  keyPhrases?: KeyPhraseItem[];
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
  const { state, toggleLessonCompleted } = useAppState();
  const [searchParams, setSearchParams] = useSearchParams();
  const scenarioParam = searchParams.get('scenario');

  const [activeTab, setActiveTab] = useState<'bot' | 'ai' | 'stt'>('bot');

  // Bot state
  const [scenarios, setScenarios] = useState<BotScenario[]>([]);
  const [botStatus, setBotStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [botError, setBotError] = useState<string | null>(null);
  const [domainFilter, setDomainFilter] = useState<DomainFilter>('all');
  const [cefrFilter, setCefrFilter] = useState<CefrFilter>('all');
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(scenarioParam ?? '');
  const [showScenariosPanel, setShowScenariosPanel] = useState<boolean>(true);
  const [currentStepId, setCurrentStepId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [userInput, setUserInput] = useState('');

  // Hidden English translations by default (per-message + optional global override)
  const [globalShowTranslations, setGlobalShowTranslations] = useState(false);
  const [revealedTranslations, setRevealedTranslations] = useState<Record<string, boolean>>({});
  const [revealedPhrases, setRevealedPhrases] = useState<Record<string, boolean>>({});
  const [hintRevealed, setHintRevealed] = useState(false);
  const [vocabSummaryOpen, setVocabSummaryOpen] = useState(false);

  // STT state
  const [sttCefr, setSttCefr] = useState<CefrFilter>('all');
  const [promptIdx, setPromptIdx] = useState(0);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [sttNotice, setSttNotice] = useState<string | null>(null);
  const [micDenied, setMicDenied] = useState(false);
  const [fallbackInput, setFallbackInput] = useState('');
  const [showPromptTranslation, setShowPromptTranslation] = useState(false);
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

  useEffect(() => {
    if (scenarioParam) {
      setSelectedScenarioId(scenarioParam);
    }
  }, [scenarioParam]);

  const filteredScenarios = useMemo(() => {
    return scenarios.filter((s) => {
      if (domainFilter !== 'all' && s.domain !== domainFilter) return false;
      if (cefrFilter !== 'all' && s.level !== cefrFilter) return false;
      return true;
    });
  }, [scenarios, domainFilter, cefrFilter]);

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
        keyPhrases: first.keyPhrases,
      },
    ]);
    setUserInput('');
    setHintRevealed(false);
    setRevealedTranslations({});
    setRevealedPhrases({});
    setVocabSummaryOpen(false);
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

  const isScenarioComplete = Boolean(
    activeScenario && currentStepId === null && messages.length > 0,
  );

  // Deduplicated session vocabulary collected across delivered steps
  const sessionVocabLearned = useMemo(() => {
    const seen = new Set<string>();
    const items: KeyPhraseItem[] = [];
    for (const msg of messages) {
      for (const kp of msg.keyPhrases ?? []) {
        if (!seen.has(kp.phraseDe)) {
          seen.add(kp.phraseDe);
          items.push(kp);
        }
      }
    }
    return items;
  }, [messages]);

  const activeFilterCount =
    (domainFilter !== 'all' ? 1 : 0) + (cefrFilter !== 'all' ? 1 : 0);

  const toggleMessageTranslation = (msgId: string) => {
    setRevealedTranslations((prev) => ({
      ...prev,
      [msgId]: !prev[msgId],
    }));
  };

  const handleKeyPhraseClick = (phrase: KeyPhraseItem) => {
    setRevealedPhrases((prev) => ({
      ...prev,
      [phrase.phraseDe]: !prev[phrase.phraseDe],
    }));
    speakGerman(phrase.phraseDe, state.settings);
  };

  const handleSelectScenario = (scenarioId: string) => {
    setSelectedScenarioId(scenarioId);
    setSearchParams({ scenario: scenarioId }, { replace: true });
  };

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
      if (!state.completedLessons.includes(activeScenario.id)) {
        toggleLessonCompleted(activeScenario.id);
      }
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
      keyPhrases: nextStep.keyPhrases,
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
    <div className="space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--app-text)]">
            Speaking &amp; Guided Tutor Bot
          </h1>
          <p className="mt-0.5 text-sm text-[var(--app-text-muted)]">
            Think in German with domain role-plays (A1–C2) and local pronunciation checks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/settings"
            title="Configure local or Gemini BYOK voice in Settings"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-2 text-xs font-semibold text-[var(--app-text)] hover:border-[var(--app-accent)]"
          >
            <Volume2 className="h-3.5 w-3.5 text-[var(--app-accent)]" aria-hidden="true" />
            <span>{getActiveVoiceLabel(state.settings)}</span>
          </Link>

          <div role="tablist" aria-label="Practice modes" className="flex flex-wrap gap-2">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'bot'}
              onClick={() => setActiveTab('bot')}
              className={[
                'inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors',
                activeTab === 'bot'
                  ? 'bg-[var(--app-accent)] text-white'
                  : 'border border-[var(--app-border)] bg-[var(--app-surface)] text-[var(--app-text)] hover:bg-[var(--app-surface-alt)]',
              ].join(' ')}
            >
              <MessageSquare className="h-4 w-4" aria-hidden="true" />
              Tutor Bot
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'ai'}
              onClick={() => setActiveTab('ai')}
              className={[
                'inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors',
                activeTab === 'ai'
                  ? 'bg-[var(--app-accent)] text-white'
                  : 'border border-[var(--app-border)] bg-[var(--app-surface)] text-[var(--app-text)] hover:bg-[var(--app-surface-alt)]',
              ].join(' ')}
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Live AI Tutor (BYOK)
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'stt'}
              onClick={() => setActiveTab('stt')}
              className={[
                'inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors',
                activeTab === 'stt'
                  ? 'bg-[var(--app-accent)] text-white'
                  : 'border border-[var(--app-border)] bg-[var(--app-surface)] text-[var(--app-text)] hover:bg-[var(--app-surface-alt)]',
              ].join(' ')}
            >
              <Mic className="h-4 w-4" aria-hidden="true" />
              Speaking (STT)
            </button>
          </div>
        </div>
      </header>

      {/* ==================== TUTOR BOT TAB ==================== */}
      {activeTab === 'bot' && (
        <div className="space-y-4">
          <CollapsibleFilters
            label="Track & Level Filters"
            activeCount={activeFilterCount}
            onReset={
              activeFilterCount > 0
                ? () => {
                    setDomainFilter('all');
                    setCefrFilter('all');
                  }
                : undefined
            }
          >
            <div className="space-y-3">
              <div>
                <p className="mb-1.5 text-xs font-semibold text-[var(--app-text-muted)]">
                  Domain Track
                </p>
                <div role="group" aria-label="Scenario domain filters" className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDomainFilter('all')}
                    aria-pressed={domainFilter === 'all'}
                    className={[
                      'rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors',
                      domainFilter === 'all'
                        ? 'bg-[var(--app-accent)] text-white'
                        : 'border border-[var(--app-border)] bg-[var(--app-surface-alt)] text-[var(--app-text)]',
                    ].join(' ')}
                  >
                    All Tracks
                  </button>
                  {DOMAIN_OPTIONS.map((dom) => (
                    <button
                      key={dom}
                      type="button"
                      onClick={() => setDomainFilter(dom)}
                      aria-pressed={domainFilter === dom}
                      className={[
                        'rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors',
                        domainFilter === dom
                          ? 'bg-[var(--app-accent)] text-white'
                          : 'border border-[var(--app-border)] bg-[var(--app-surface-alt)] text-[var(--app-text)]',
                      ].join(' ')}
                    >
                      {dom}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-xs font-semibold text-[var(--app-text-muted)]">
                  CEFR Level
                </p>
                <div role="group" aria-label="Scenario CEFR filters" className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCefrFilter('all')}
                    aria-pressed={cefrFilter === 'all'}
                    className={[
                      'rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors',
                      cefrFilter === 'all'
                        ? 'bg-[var(--app-accent)] text-white'
                        : 'border border-[var(--app-border)] bg-[var(--app-surface-alt)] text-[var(--app-text)]',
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
                        'rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors',
                        cefrFilter === lvl
                          ? 'bg-[var(--app-accent)] text-white'
                          : 'border border-[var(--app-border)] bg-[var(--app-surface-alt)] text-[var(--app-text)]',
                      ].join(' ')}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </CollapsibleFilters>

          {botStatus === 'loading' && (
            <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-10 text-center text-sm text-[var(--app-text-muted)]">
              Loading tutor scenarios...
            </div>
          )}

          {botStatus === 'error' && (
            <div
              role="alert"
              className="rounded-2xl border border-[var(--die-border)] bg-[var(--die-bg)] p-6 text-center"
            >
              <p className="text-sm font-semibold text-[var(--die-text)]">
                {botError ?? 'Could not load scenarios.'}
              </p>
              <button
                type="button"
                onClick={fetchScenarios}
                className="mt-3 inline-flex items-center gap-2 rounded-xl bg-[var(--app-accent)] px-4 py-2 text-sm font-semibold text-white"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Retry
              </button>
            </div>
          )}

          {botStatus === 'ready' && filteredScenarios.length === 0 && (
            <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-8 text-center">
              <p className="text-sm text-[var(--app-text-muted)]">
                No tutor scenarios match this track and CEFR filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setDomainFilter('all');
                  setCefrFilter('all');
                }}
                className="mt-3 rounded-xl bg-[var(--app-accent)] px-4 py-2 text-xs font-semibold text-white"
              >
                Show All Scenarios
              </button>
            </div>
          )}

          {botStatus === 'ready' && filteredScenarios.length > 0 && activeScenario && (
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Collapsible Scenario Picker */}
              {showScenariosPanel && (
                <aside
                  aria-label="Scenario list"
                  className="max-h-[68vh] space-y-2 overflow-y-auto pr-1 lg:col-span-4"
                >
                  <p className="text-xs font-semibold text-[var(--app-text-muted)]">
                    {filteredScenarios.length}{' '}
                    {filteredScenarios.length === 1 ? 'scenario' : 'scenarios'}
                  </p>
                  {filteredScenarios.map((sc) => {
                    const selected = sc.id === activeScenario.id;
                    const done = state.completedLessons.includes(sc.id);
                    return (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => handleSelectScenario(sc.id)}
                        className={[
                          'w-full rounded-2xl border p-3.5 text-left transition-colors',
                          selected
                            ? 'border-[var(--app-accent)] bg-[var(--app-accent-soft)]'
                            : 'border-[var(--app-border)] bg-[var(--app-surface)] hover:bg-[var(--app-surface-alt)]',
                        ].join(' ')}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-sm font-bold text-[var(--app-text)]">
                            {sc.title}
                          </span>
                          <div className="flex shrink-0 items-center gap-1">
                            {done && (
                              <CheckCircle2
                                className="h-3.5 w-3.5 text-[var(--das-text)]"
                                aria-label="Completed scenario"
                              />
                            )}
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${getCefrBadgeClasses(sc.level)}`}
                            >
                              {sc.level}
                            </span>
                          </div>
                        </div>
                        <p className="mt-1 text-[11px] font-semibold text-[var(--app-accent-text)]">
                          {sc.domain} · {sc.steps.length} turns
                        </p>
                        <p className="mt-1 text-xs text-[var(--app-text-muted)]">
                          {sc.description}
                        </p>
                      </button>
                    );
                  })}
                </aside>
              )}

              {/* Chat Thread */}
              <section
                className={`flex flex-col justify-between rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 shadow-xs ${showScenariosPanel ? 'lg:col-span-8' : 'lg:col-span-12'}`}
              >
                <div>
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--app-border)] pb-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${getCefrBadgeClasses(activeScenario.level)}`}
                        >
                          {activeScenario.level}
                        </span>
                        <span className="text-xs font-semibold text-[var(--app-accent-text)]">
                          {activeScenario.domain}
                        </span>
                      </div>
                      <h2 className="mt-1 text-lg font-bold text-[var(--app-text)]">
                        {activeScenario.title}
                      </h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowScenariosPanel((v) => !v)}
                        aria-expanded={showScenariosPanel}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-3 py-1.5 text-xs font-semibold text-[var(--app-text)] hover:border-[var(--app-accent)]"
                      >
                        {showScenariosPanel ? (
                          <PanelLeftClose className="h-3.5 w-3.5 text-[var(--app-accent)]" aria-hidden="true" />
                        ) : (
                          <PanelLeftOpen className="h-3.5 w-3.5 text-[var(--app-accent)]" aria-hidden="true" />
                        )}
                        {showScenariosPanel
                          ? 'Hide Scenarios'
                          : `Show Scenarios (${filteredScenarios.length})`}
                      </button>

                      <InfoPopover buttonLabel="Options" title="Tutor Options">
                        <label className="flex cursor-pointer items-center justify-between gap-3 text-xs font-semibold text-[var(--app-text)]">
                          <span className="flex items-center gap-1.5">
                            <Languages className="h-3.5 w-3.5 text-[var(--app-accent)]" />
                            Show all English translations
                          </span>
                          <input
                            type="checkbox"
                            checked={globalShowTranslations}
                            onChange={(e) => setGlobalShowTranslations(e.target.checked)}
                            className="h-4 w-4 accent-[var(--app-accent)]"
                          />
                        </label>
                        <p className="mt-2 text-[11px] leading-relaxed text-[var(--app-text-muted)]">
                          Translations stay hidden by default so you practice reading German
                          first. Tap any Key Phrase badge to hear it aloud and reveal its
                          meaning.
                        </p>
                      </InfoPopover>

                      <button
                        type="button"
                        onClick={() => startScenario(activeScenario)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-3 py-1.5 text-xs font-semibold text-[var(--app-text)] hover:opacity-90"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        Restart
                      </button>
                    </div>
                  </div>

                  <div className="space-y-4" aria-live="polite">
                    {messages.map((msg) => {
                      const translationVisible =
                        globalShowTranslations || Boolean(revealedTranslations[msg.id]);

                      return (
                        <div
                          key={msg.id}
                          className={[
                            'flex flex-col',
                            msg.sender === 'user' ? 'items-end' : 'items-start',
                          ].join(' ')}
                        >
                          <div
                            className={[
                              'max-w-[88%] rounded-2xl px-4 py-3 text-sm',
                              msg.sender === 'user'
                                ? 'bg-[var(--app-accent)] text-white'
                                : msg.sender === 'hint'
                                  ? 'border border-[var(--app-border)] bg-[var(--app-warm-soft)] text-[var(--app-text)]'
                                  : 'border border-[var(--app-border)] bg-[var(--app-surface-alt)] text-[var(--app-text)]',
                            ].join(' ')}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-medium leading-relaxed">{msg.textDe}</p>
                              {msg.sender === 'bot' && (
                                <button
                                  type="button"
                                  aria-label={`Speak bot message: ${msg.textDe}`}
                                  onClick={() => speakGerman(msg.textDe, state.settings)}
                                  className="shrink-0 rounded-lg p-1 text-[var(--app-accent)] hover:bg-[var(--app-surface)]"
                                >
                                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                                </button>
                              )}
                            </div>

                            {msg.textEn && (
                              <div className="mt-2">
                                {translationVisible && (
                                  <p className="mb-1 text-xs text-[var(--app-text-muted)]">
                                    {msg.textEn}
                                  </p>
                                )}
                                {!globalShowTranslations && (
                                  <button
                                    type="button"
                                    onClick={() => toggleMessageTranslation(msg.id)}
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--app-accent-text)] hover:underline"
                                  >
                                    <Languages className="h-3 w-3" aria-hidden="true" />
                                    {translationVisible ? 'Hide Translation' : 'Show Translation'}
                                  </button>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Inline Key Phrase Badges */}
                          {msg.sender === 'bot' && msg.keyPhrases && msg.keyPhrases.length > 0 && (
                            <div className="mt-1.5 flex max-w-[88%] flex-wrap gap-1.5">
                              {msg.keyPhrases.map((kp) => {
                                const open = Boolean(revealedPhrases[kp.phraseDe]);
                                return (
                                  <button
                                    key={kp.phraseDe}
                                    type="button"
                                    onClick={() => handleKeyPhraseClick(kp)}
                                    aria-pressed={open}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--app-text)] transition-colors hover:border-[var(--app-accent)]"
                                  >
                                    <Bookmark
                                      className="h-3 w-3 text-[var(--app-warm)]"
                                      aria-hidden="true"
                                    />
                                    <span>Key Phrase: {kp.phraseDe}</span>
                                    {open && (
                                      <span className="text-[var(--app-text-muted)]">
                                        · {kp.meaningEn}
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Active Step Controls */}
                <div className="mt-5 border-t border-[var(--app-border)] pt-4">
                  {isScenarioComplete ? (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--das-border)] bg-[var(--das-bg)] p-3.5 text-sm text-[var(--das-text)]">
                        <span className="inline-flex items-center gap-2 font-semibold">
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          Scenario completed!
                        </span>
                        <button
                          type="button"
                          onClick={() => startScenario(activeScenario)}
                          className="rounded-lg bg-[var(--app-accent)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--app-accent-hover)]"
                        >
                          Practice Again
                        </button>
                      </div>

                      {/* Collapsible Session Vocab Learned Summary */}
                      {sessionVocabLearned.length > 0 && (
                        <div className="overflow-hidden rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)]">
                          <button
                            type="button"
                            aria-expanded={vocabSummaryOpen}
                            onClick={() => setVocabSummaryOpen((o) => !o)}
                            className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-bold text-[var(--app-text)]"
                          >
                            <span>
                              Session Vocab Learned ({sessionVocabLearned.length})
                            </span>
                            {vocabSummaryOpen ? (
                              <ChevronDown className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <ChevronRight className="h-4 w-4" aria-hidden="true" />
                            )}
                          </button>

                          {vocabSummaryOpen && (
                            <div className="space-y-2 border-t border-[var(--app-border)] p-3.5">
                              {sessionVocabLearned.map((item) => (
                                <div
                                  key={item.phraseDe}
                                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-2 text-xs"
                                >
                                  <div className="flex flex-wrap items-center gap-2">
                                    {item.article && (
                                      <span
                                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${getArticleBadgeClasses(item.article)}`}
                                      >
                                        {item.article}
                                      </span>
                                    )}
                                    <span className="font-bold text-[var(--app-text)]">
                                      {item.phraseDe}
                                    </span>
                                    <span className="text-[var(--app-text-muted)]">
                                      — {item.meaningEn}
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      aria-label={`Speak phrase ${item.phraseDe}`}
                                      onClick={() => speakGerman(item.phraseDe, state.settings)}
                                      className="rounded-lg border border-[var(--app-border)] p-1.5 text-[var(--app-accent)] hover:bg-[var(--app-surface-alt)]"
                                    >
                                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    </button>
                                    <Link
                                      to={`/dictionary?q=${encodeURIComponent(item.phraseDe)}`}
                                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--app-border)] px-2 py-1 text-[11px] font-semibold text-[var(--app-accent-text)] hover:border-[var(--app-accent)]"
                                    >
                                      Lookup
                                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                    </Link>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ) : currentStep ? (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setHintRevealed((h) => !h)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--app-warm)] hover:underline"
                        >
                          <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                          {hintRevealed ? 'Hide Hint' : 'Show Hint'}
                        </button>
                        <span className="text-[11px] text-[var(--app-text-muted)]">
                          Tap a quick reply or write your own German response
                        </span>
                      </div>

                      {hintRevealed && (
                        <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-warm-soft)] p-3 text-xs text-[var(--app-text)]">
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
                            className="rounded-xl border border-[var(--app-border)] bg-[var(--app-accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--app-accent-text)] transition-opacity hover:opacity-85"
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
                          className="flex-1 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-3.5 py-2 text-sm text-[var(--app-text)] focus:border-[var(--app-accent)] focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={!userInput.trim()}
                          aria-label="Send reply"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--app-accent)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--app-accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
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

      {/* ==================== LIVE AI TUTOR (BYOK) TAB ==================== */}
      {activeTab === 'ai' && (
        <AiTutorPanel
          scenarios={scenarios}
          initialScenarioId={activeScenario?.id}
          onFallbackToPreset={() => setActiveTab('bot')}
        />
      )}

      {/* ==================== SPEAKING (STT) TAB ==================== */}
      {activeTab === 'stt' && (
        <section className="mx-auto max-w-2xl space-y-5 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-6 shadow-xs">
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
                    ? 'bg-[var(--app-accent)] text-white'
                    : 'border border-[var(--app-border)] bg-[var(--app-surface-alt)] text-[var(--app-text)]',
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
                      ? 'bg-[var(--app-accent)] text-white'
                      : 'border border-[var(--app-border)] bg-[var(--app-surface-alt)] text-[var(--app-text)]',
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
                setShowPromptTranslation(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-3 py-1.5 text-xs font-semibold text-[var(--app-text)] hover:opacity-90"
            >
              <Sparkles className="h-3.5 w-3.5 text-[var(--app-accent)]" aria-hidden="true" />
              Next Prompt
            </button>
          </div>

          <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${getCefrBadgeClasses(activePrompt.cefr)}`}
                >
                  {activePrompt.cefr}
                </span>
                <p className="mt-2 text-lg font-bold text-[var(--app-text)]">
                  {activePrompt.de}
                </p>
                {showPromptTranslation && (
                  <p className="mt-1 text-xs text-[var(--app-text-muted)]">
                    {activePrompt.en}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => setShowPromptTranslation((s) => !s)}
                  className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--app-accent-text)] hover:underline"
                >
                  <Languages className="h-3 w-3" aria-hidden="true" />
                  {showPromptTranslation ? 'Hide Translation' : 'Show Translation'}
                </button>
              </div>
              <button
                type="button"
                aria-label="Hear target sentence"
                onClick={() => speakGerman(activePrompt.de, state.settings)}
                className="shrink-0 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-2 text-xs font-semibold text-[var(--app-accent)] hover:border-[var(--app-accent)]"
              >
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {!sttSupported || micDenied ? (
            <div
              role="status"
              className="rounded-xl border border-[var(--app-border)] bg-[var(--app-warm-soft)] p-4 text-sm text-[var(--app-text)]"
            >
              <div className="flex items-start gap-2">
                <MicOff className="mt-0.5 h-4 w-4 shrink-0 text-[var(--app-warm)]" aria-hidden="true" />
                <div>
                  <p className="font-semibold">
                    {!sttSupported
                      ? 'Speech-to-Text is not supported in this browser.'
                      : 'Microphone access is unavailable.'}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--app-text-muted)]">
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
                    ? 'bg-[var(--die-text)]'
                    : 'bg-[var(--app-accent)] hover:bg-[var(--app-accent-hover)]',
                ].join(' ')}
              >
                <Mic className="h-4 w-4" aria-hidden="true" />
                {listening ? 'Stop Listening' : 'Start Listening (de-DE)'}
              </button>

              {listening && (
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--die-text)]">
                  <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[var(--die-text)]" />
                  Listening (de-DE)...
                </span>
              )}
            </div>
          )}

          {sttNotice && sttSupported && !micDenied && (
            <p role="alert" className="text-xs font-medium text-[var(--app-warm)]">
              {sttNotice}
            </p>
          )}

          <form onSubmit={handleFallbackCheck} className="space-y-2">
            <label
              htmlFor="stt-fallback-input"
              className="block text-xs font-semibold text-[var(--app-text-muted)]"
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
                className="flex-1 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-3.5 py-2 text-sm text-[var(--app-text)] focus:border-[var(--app-accent)] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!fallbackInput.trim()}
                className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-4 py-2 text-sm font-semibold text-[var(--app-text)] hover:border-[var(--app-accent)] disabled:opacity-50"
              >
                Check Match
              </button>
            </div>
          </form>

          {activeSpokenText.trim() && similarity && (
            <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--app-text-muted)]">
                Captured Text
              </p>
              <p className="mt-1 text-sm font-medium text-[var(--app-text)]">
                {activeSpokenText}
              </p>
              <div className="mt-3 flex items-center gap-3">
                <span
                  className={[
                    'rounded-full border px-3 py-1 text-xs font-bold',
                    similarity.verdict === 'excellent'
                      ? 'border-[var(--das-border)] bg-[var(--das-bg)] text-[var(--das-text)]'
                      : similarity.verdict === 'good'
                        ? 'border-[var(--app-border)] bg-[var(--app-warm-soft)] text-[var(--app-warm)]'
                        : 'border-[var(--die-border)] bg-[var(--die-bg)] text-[var(--die-text)]',
                  ].join(' ')}
                >
                  Similarity: {similarity.score}%
                </span>
                <span className="text-xs font-semibold text-[var(--app-text)]">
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
