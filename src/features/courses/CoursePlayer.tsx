import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  HelpCircle,
  Languages,
  Layers,
  Lightbulb,
  MessageSquare,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAppState } from '../../app/AppStateContext';
import { getArticleBadgeClasses } from '../../lib/articleStyle';
import { getCefrBadgeClasses } from '../../lib/cefrStyle';
import { evaluateBotReply } from '../../lib/practiceHelpers';
import { speakGerman } from '../../lib/tts';
import {
  loadBotScenarios,
  loadGrammarUnits,
  loadQuizzes,
  loadVocab,
} from '../../lib/vocabData';
import type {
  BotScenario,
  CourseModule,
  GrammarUnit,
  KeyPhraseItem,
  QuizItem,
  VocabItem,
} from '../../types/content';

export type CourseStepId = 'learn' | 'vocab' | 'roleplay' | 'quiz';

interface CoursePlayerProps {
  module: CourseModule;
  nextModule: CourseModule | null;
  initialStep: CourseStepId;
  vocabDeckParam: string;
  onBack: () => void;
  onSelectNextModule: (nextMod: CourseModule) => void;
}

interface InlineChatMsg {
  id: string;
  sender: 'bot' | 'user' | 'hint';
  textDe: string;
  textEn?: string;
  keyPhrases?: KeyPhraseItem[];
}

export function CoursePlayer({
  module,
  nextModule,
  initialStep,
  vocabDeckParam,
  onBack,
  onSelectNextModule,
}: CoursePlayerProps) {
  const { state, toggleLessonCompleted } = useAppState();
  const [activeStep, setActiveStep] = useState<CourseStepId>(initialStep);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [unit, setUnit] = useState<GrammarUnit | null>(null);
  const [vocabDeck, setVocabDeck] = useState<VocabItem[]>([]);
  const [scenario, setScenario] = useState<BotScenario | null>(null);
  const [checkpointQuiz, setCheckpointQuiz] = useState<QuizItem[]>([]);

  // Step 2: Vocab Sprint inline flip-card state
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [masteredIds, setMasteredIds] = useState<string[]>([]);

  // Step 3: Inline Role-Play state
  const [chatMsgs, setChatMsgs] = useState<InlineChatMsg[]>([]);
  const [botStepId, setBotStepId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [revealedEn, setRevealedEn] = useState<Record<string, boolean>>({});
  const [revealedPhrases, setRevealedPhrases] = useState<Record<string, boolean>>({});

  // Step 4: Checkpoint Quiz state
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizPicked, setQuizPicked] = useState<string | null>(null);
  const [quizClozeInput, setQuizClozeInput] = useState('');
  const [quizScore, setQuizScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  const vocabDoneId = `course-step:${module.id}:vocab`;
  const quizDoneId = `course-step:${module.id}:quiz`;

  const stepDoneMap: Record<CourseStepId, boolean> = {
    learn: state.completedLessons.includes(module.grammarUnitId),
    vocab: state.completedLessons.includes(vocabDoneId),
    roleplay:
      state.completedLessons.includes(module.scenarioId) ||
      state.completedLessons.includes(`course-step:${module.id}:practice`),
    quiz: state.completedLessons.includes(quizDoneId),
  };

  useEffect(() => {
    setActiveStep(initialStep);
  }, [module.id, initialStep]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);

    Promise.all([loadGrammarUnits(), loadVocab(), loadBotScenarios(), loadQuizzes()])
      .then(([units, allVocab, scenarios, allQuizzes]) => {
        if (!active) return;

        const foundUnit = units.find((u) => u.id === module.grammarUnitId) ?? null;
        setUnit(foundUnit);

        // Build focused 8-card sprint deck matching module CEFR + key vocabulary + deck hint
        const keyWordsLower = new Set(
          (foundUnit?.keyVocabulary ?? []).map((kv) => kv.word.toLowerCase()),
        );
        const prioritized = allVocab.filter(
          (v) =>
            keyWordsLower.has(v.german.toLowerCase()) ||
            (v.cefr === module.cefr &&
              (vocabDeckParam === 'all' ||
                v.type === vocabDeckParam ||
                v.category === vocabDeckParam)),
        );
        const fallback = allVocab.filter((v) => v.cefr === module.cefr);
        const merged = [...prioritized, ...fallback];
        const uniqueDeck: VocabItem[] = [];
        const seen = new Set<string>();
        for (const item of merged) {
          if (!seen.has(item.id)) {
            seen.add(item.id);
            uniqueDeck.push(item);
            if (uniqueDeck.length >= 8) break;
          }
        }
        setVocabDeck(uniqueDeck);
        setCardIdx(0);
        setFlipped(false);
        setMasteredIds([]);

        // Role-Play scenario
        const foundScenario = scenarios.find((s) => s.id === module.scenarioId) ?? null;
        setScenario(foundScenario);
        if (foundScenario && foundScenario.steps.length > 0) {
          const first = foundScenario.steps[0];
          setBotStepId(first.id);
          setChatMsgs([
            {
              id: `bot-${first.id}`,
              sender: 'bot',
              textDe: first.botTextDe,
              textEn: first.botTextEn,
              keyPhrases: first.keyPhrases,
            },
          ]);
        } else {
          setBotStepId(null);
          setChatMsgs([]);
        }
        setReplyText('');
        setShowHint(false);
        setRevealedEn({});
        setRevealedPhrases({});

        // Build 4-question checkpoint quiz (unit quickChecks + curated quizzes)
        const quickAsQuiz: QuizItem[] = (foundUnit?.quickChecks ?? []).map((qc) => ({
          id: `cp-${qc.id}`,
          type: 'mcq',
          cefr: module.cefr,
          prompt: qc.prompt,
          options: qc.options,
          answer: qc.answer,
          explanation: qc.explanation,
          sourceRef: module.id,
        }));
        const extraPool = allQuizzes.filter(
          (q) => q.cefr === module.cefr && q.type === module.quizModeHint,
        );
        const backupPool = allQuizzes.filter((q) => q.cefr === module.cefr);
        const seenQuizIds = new Set<string>();
        const combinedQuiz: QuizItem[] = [];
        for (const item of [...quickAsQuiz, ...extraPool, ...backupPool]) {
          if (!seenQuizIds.has(item.id)) {
            seenQuizIds.add(item.id);
            combinedQuiz.push(item);
            if (combinedQuiz.length >= 4) break;
          }
        }
        setCheckpointQuiz(combinedQuiz);
        setQuizIdx(0);
        setQuizPicked(null);
        setQuizClozeInput('');
        setQuizScore(0);
        setQuizDone(false);

        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : 'Unable to load module content.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [module, vocabDeckParam]);

  const markDone = (id: string) => {
    if (!state.completedLessons.includes(id)) {
      toggleLessonCompleted(id);
    }
  };

  // Step 3 helpers
  const activeBotStep = useMemo(() => {
    if (!scenario || !botStepId) return null;
    return scenario.steps.find((s) => s.id === botStepId) ?? null;
  }, [scenario, botStepId]);

  const isRolePlayFinished = Boolean(scenario && botStepId === null && chatMsgs.length > 0);

  const handleBotReply = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || !scenario || !activeBotStep) return;

    const userMsg: InlineChatMsg = {
      id: `user-${Date.now()}`,
      sender: 'user',
      textDe: trimmed,
    };

    const evalRes = evaluateBotReply(trimmed, activeBotStep.expectedPatterns);
    if (!evalRes.matched) {
      setChatMsgs((prev) => [
        ...prev,
        userMsg,
        {
          id: `hint-${Date.now() + 1}`,
          sender: 'hint',
          textDe: `Fast! ${activeBotStep.hints[0] ?? 'Try one of the suggested phrases below.'}`,
          textEn: `Quick replies: ${activeBotStep.quickReplies.join(' · ')}`,
        },
      ]);
      setReplyText('');
      setShowHint(true);
      return;
    }

    if (!activeBotStep.nextStepId) {
      setChatMsgs((prev) => [
        ...prev,
        userMsg,
        {
          id: `done-${Date.now() + 1}`,
          sender: 'bot',
          textDe: 'Sehr gut! Du hast diesen Dialog erfolgreich beendet.',
          textEn: 'Very good! You completed this dialogue successfully.',
        },
      ]);
      setBotStepId(null);
      setReplyText('');
      setShowHint(false);
      markDone(scenario.id);
      return;
    }

    const next = scenario.steps.find((s) => s.id === activeBotStep.nextStepId);
    if (!next) {
      setBotStepId(null);
      return;
    }
    setChatMsgs((prev) => [
      ...prev,
      userMsg,
      {
        id: `bot-${next.id}-${Date.now() + 1}`,
        sender: 'bot',
        textDe: next.botTextDe,
        textEn: next.botTextEn,
        keyPhrases: next.keyPhrases,
      },
    ]);
    setBotStepId(next.id);
    setReplyText('');
    setShowHint(false);
  };

  const handleRolePlaySubmit = (e: FormEvent) => {
    e.preventDefault();
    handleBotReply(replyText);
  };

  // Step 4 helpers
  const activeQuestion = checkpointQuiz[quizIdx] ?? null;

  const submitOptionQuiz = (opt: string) => {
    if (!activeQuestion || quizPicked !== null) return;
    setQuizPicked(opt);
    if (opt === activeQuestion.answer) {
      setQuizScore((s) => s + 1);
    }
  };

  const submitClozeQuiz = (e: FormEvent) => {
    e.preventDefault();
    if (!activeQuestion || quizPicked !== null || !quizClozeInput.trim()) return;
    const val = quizClozeInput.trim();
    setQuizPicked(val);
    if (val.toLowerCase() === activeQuestion.answer.toLowerCase()) {
      setQuizScore((s) => s + 1);
    }
  };

  const advanceQuizQuestion = () => {
    if (quizIdx + 1 >= checkpointQuiz.length) {
      setQuizDone(true);
      markDone(quizDoneId);
      return;
    }
    setQuizIdx((i) => i + 1);
    setQuizPicked(null);
    setQuizClozeInput('');
  };

  const currentVocabCard = vocabDeck[cardIdx % Math.max(1, vocabDeck.length)] ?? null;
  const doneStepCount = Object.values(stepDoneMap).filter(Boolean).length;

  const STEP_TABS: Array<{ id: CourseStepId; label: string; num: number; icon: typeof BookOpen }> = [
    { id: 'learn', label: 'Learn', num: 1, icon: BookOpen },
    { id: 'vocab', label: 'Vocab Sprint', num: 2, icon: Layers },
    { id: 'roleplay', label: 'Role-Play', num: 3, icon: MessageSquare },
    { id: 'quiz', label: 'Checkpoint Quiz', num: 4, icon: HelpCircle },
  ];

  return (
    <div className="space-y-5">
      {/* Player Header */}
      <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-3 py-1.5 text-xs font-semibold text-[var(--app-text)] hover:border-[var(--app-accent)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Modules
          </button>

          <span className="rounded-full border border-[var(--das-border)] bg-[var(--das-bg)] px-3 py-1 text-xs font-bold text-[var(--das-text)]">
            {doneStepCount}/4 Steps Completed
          </span>
        </div>

        <div className="mt-4">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${getCefrBadgeClasses(module.cefr)}`}
            >
              {module.cefr}
            </span>
            <span className="text-xs font-semibold text-[var(--app-text-muted)]">
              Module {module.order}
            </span>
          </div>
          <h2 className="mt-1 text-xl font-bold text-[var(--app-text)]">{module.title}</h2>
          <p className="mt-0.5 text-sm text-[var(--app-text-muted)]">{module.goal}</p>
        </div>

        {/* 4-Step Progress Stepper */}
        <nav aria-label="Course module steps" className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {STEP_TABS.map((st) => {
            const Icon = st.icon;
            const active = activeStep === st.id;
            const done = stepDoneMap[st.id];
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setActiveStep(st.id)}
                aria-current={active ? 'step' : undefined}
                className={[
                  'flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition-colors',
                  active
                    ? 'border-[var(--app-accent)] bg-[var(--app-accent)] text-white'
                    : done
                      ? 'border-[var(--das-border)] bg-[var(--das-bg)] text-[var(--das-text)]'
                      : 'border-[var(--app-border)] bg-[var(--app-surface-alt)] text-[var(--app-text)] hover:border-[var(--app-accent)]',
                ].join(' ')}
              >
                <span className="flex items-center gap-1.5 truncate">
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {st.num}. {st.label}
                  </span>
                </span>
                {done && !active && (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {loading && (
        <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-10 text-center text-sm text-[var(--app-text-muted)]">
          Preparing module workspace...
        </div>
      )}

      {loadError && (
        <div
          role="alert"
          className="rounded-2xl border border-[var(--die-border)] bg-[var(--die-bg)] p-6 text-center text-sm font-semibold text-[var(--die-text)]"
        >
          {loadError}
        </div>
      )}

      {/* ==================== STEP 1: LEARN ==================== */}
      {!loading && !loadError && activeStep === 'learn' && unit && (
        <section className="space-y-5 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--app-border)] pb-3">
            <div>
              <h3 className="text-lg font-bold text-[var(--app-text)]">{unit.title}</h3>
              <p className="text-xs text-[var(--app-text-muted)]">{unit.summary}</p>
            </div>
            <Link
              to={`/grammar?unit=${encodeURIComponent(unit.id)}`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--app-accent-text)] hover:underline"
            >
              Open full Grammar Lab
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>

          <p className="text-sm leading-relaxed text-[var(--app-text)]">{unit.ruleExplanation}</p>

          {unit.formulaRows.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-[var(--app-border)]">
              <table className="min-w-full divide-y divide-[var(--app-border)] text-left text-xs">
                <thead className="bg-[var(--app-surface-alt)] font-bold text-[var(--app-text)]">
                  <tr>
                    <th className="px-3.5 py-2">Pattern</th>
                    <th className="px-3.5 py-2">Form</th>
                    <th className="px-3.5 py-2">Example</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--app-border)]">
                  {unit.formulaRows.map((row) => (
                    <tr key={row.label}>
                      <td className="px-3.5 py-2 font-semibold text-[var(--app-accent-text)]">
                        {row.label}
                      </td>
                      <td className="px-3.5 py-2 text-[var(--app-text)]">{row.pattern}</td>
                      <td className="px-3.5 py-2 text-[var(--app-text)]">{row.example}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--app-text-muted)]">
              Listen to Examples
            </p>
            {unit.examples.map((ex) => (
              <button
                key={ex.de}
                type="button"
                onClick={() => speakGerman(ex.de, state.settings)}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-4 py-3 text-left hover:border-[var(--app-accent)]"
              >
                <div>
                  <p className="text-sm font-semibold text-[var(--app-text)]">{ex.de}</p>
                  <p className="text-xs text-[var(--app-text-muted)]">{ex.en}</p>
                </div>
                <Volume2 className="h-4 w-4 shrink-0 text-[var(--app-accent)]" aria-hidden="true" />
              </button>
            ))}
          </div>

          <div className="flex justify-end border-t border-[var(--app-border)] pt-4">
            <button
              type="button"
              onClick={() => {
                markDone(module.grammarUnitId);
                setActiveStep('vocab');
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--app-accent)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--app-accent-hover)]"
            >
              Mark Learn Done &amp; Next: Vocab Sprint
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* ==================== STEP 2: VOCAB SPRINT ==================== */}
      {!loading && !loadError && activeStep === 'vocab' && (
        <section className="space-y-5 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--app-border)] pb-3">
            <div>
              <h3 className="text-lg font-bold text-[var(--app-text)]">
                Inline Vocab Sprint ({masteredIds.length}/{vocabDeck.length} reviewed)
              </h3>
              <p className="text-xs text-[var(--app-text-muted)]">
                Focus: {module.vocabCategoryHint} · Tap card to flip
              </p>
            </div>
            <Link
              to={`/flashcards?cefr=${module.cefr}&deck=${vocabDeckParam}`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--app-accent-text)] hover:underline"
            >
              Open full Flashcards
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>

          {currentVocabCard ? (
            <div className="space-y-4">
              <div
                role="button"
                tabIndex={0}
                onClick={() => setFlipped((f) => !f)}
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault();
                    setFlipped((f) => !f);
                  }
                }}
                aria-label={`Sprint card for ${currentVocabCard.german}`}
                className="cursor-pointer rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] p-6 text-center transition-colors hover:border-[var(--app-accent)]"
              >
                <div className="mb-3 flex items-center justify-between text-xs text-[var(--app-text-muted)]">
                  <span>
                    Card {(cardIdx % vocabDeck.length) + 1} of {vocabDeck.length}
                  </span>
                  <button
                    type="button"
                    aria-label={`Speak ${currentVocabCard.german}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      speakGerman(
                        currentVocabCard.article
                          ? `${currentVocabCard.article} ${currentVocabCard.german}`
                          : currentVocabCard.german,
                        state.settings,
                      );
                    }}
                    className="rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] p-1.5 text-[var(--app-accent)]"
                  >
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                {currentVocabCard.article && (
                  <span
                    className={`mb-2 inline-block rounded-full border px-3 py-0.5 text-xs font-bold ${getArticleBadgeClasses(currentVocabCard.article)}`}
                  >
                    {currentVocabCard.article}
                  </span>
                )}

                <p className="text-2xl font-bold text-[var(--app-text)]">
                  {currentVocabCard.article
                    ? `${currentVocabCard.article} ${currentVocabCard.german}`
                    : currentVocabCard.german}
                </p>

                {flipped ? (
                  <div className="mt-4 space-y-1.5 border-t border-[var(--app-border)] pt-4">
                    <p className="text-base font-bold text-[var(--app-accent-text)]">
                      {currentVocabCard.english}
                    </p>
                    <p className="text-xs text-[var(--app-text)]">{currentVocabCard.exampleDe}</p>
                    <p className="text-xs text-[var(--app-text-muted)]">
                      {currentVocabCard.exampleEn}
                    </p>
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-[var(--app-text-muted)]">
                    Click to reveal meaning &amp; example
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setFlipped((f) => !f)}
                  className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-4 py-2 text-xs font-semibold text-[var(--app-text)]"
                >
                  {flipped ? 'Hide Answer' : 'Flip Card'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (!masteredIds.includes(currentVocabCard.id)) {
                      setMasteredIds((prev) => [...prev, currentVocabCard.id]);
                    }
                    setFlipped(false);
                    setCardIdx((i) => i + 1);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--das-border)] bg-[var(--das-bg)] px-4 py-2 text-xs font-bold text-[var(--das-text)]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Got It → Next Card
                </button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-[var(--app-text-muted)]">
              No sprint cards found for this module.
            </p>
          )}

          <div className="flex justify-end border-t border-[var(--app-border)] pt-4">
            <button
              type="button"
              onClick={() => {
                markDone(vocabDoneId);
                setActiveStep('roleplay');
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--app-accent)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--app-accent-hover)]"
            >
              Complete Vocab &amp; Next: Role-Play
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* ==================== STEP 3: ROLE-PLAY ==================== */}
      {!loading && !loadError && activeStep === 'roleplay' && (
        <section className="space-y-5 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--app-border)] pb-3">
            <div>
              <h3 className="text-lg font-bold text-[var(--app-text)]">
                {scenario?.title ?? 'Inline Role-Play'}
              </h3>
              <p className="text-xs text-[var(--app-text-muted)]">
                {scenario?.domain} · Read German first; tap Show Translation only if needed
              </p>
            </div>
            <Link
              to={`/practice?scenario=${encodeURIComponent(module.scenarioId)}`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--app-accent-text)] hover:underline"
            >
              Open full Tutor Bot
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>

          <div className="space-y-3" aria-live="polite">
            {chatMsgs.map((msg) => {
              const shown = Boolean(revealedEn[msg.id]);
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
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
                          aria-label={`Speak ${msg.textDe}`}
                          onClick={() => speakGerman(msg.textDe, state.settings)}
                          className="shrink-0 rounded-lg p-1 text-[var(--app-accent)]"
                        >
                          <Volume2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    {msg.textEn && (
                      <div className="mt-1.5">
                        {shown && (
                          <p className="mb-1 text-xs text-[var(--app-text-muted)]">{msg.textEn}</p>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedEn((prev) => ({ ...prev, [msg.id]: !prev[msg.id] }))
                          }
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--app-accent-text)] hover:underline"
                        >
                          <Languages className="h-3 w-3" aria-hidden="true" />
                          {shown ? 'Hide Translation' : 'Show Translation'}
                        </button>
                      </div>
                    )}
                  </div>

                  {msg.sender === 'bot' && msg.keyPhrases && msg.keyPhrases.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {msg.keyPhrases.map((kp) => {
                        const open = Boolean(revealedPhrases[kp.phraseDe]);
                        return (
                          <button
                            key={kp.phraseDe}
                            type="button"
                            onClick={() => {
                              setRevealedPhrases((p) => ({
                                ...p,
                                [kp.phraseDe]: !p[kp.phraseDe],
                              }));
                              speakGerman(kp.phraseDe, state.settings);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--app-text)]"
                          >
                            <Bookmark className="h-3 w-3 text-[var(--app-warm)]" aria-hidden="true" />
                            <span>Key Phrase: {kp.phraseDe}</span>
                            {open && (
                              <span className="text-[var(--app-text-muted)]">· {kp.meaningEn}</span>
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

          {isRolePlayFinished ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--das-border)] bg-[var(--das-bg)] p-4 text-sm text-[var(--das-text)]">
              <span className="inline-flex items-center gap-2 font-bold">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Role-Play complete!
              </span>
              <button
                type="button"
                onClick={() => setActiveStep('quiz')}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--app-accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--app-accent-hover)]"
              >
                Continue to Checkpoint Quiz
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : activeBotStep ? (
            <div className="space-y-3 border-t border-[var(--app-border)] pt-4">
              <button
                type="button"
                onClick={() => setShowHint((h) => !h)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--app-warm)] hover:underline"
              >
                <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                {showHint ? 'Hide Hint' : 'Show Hint'}
              </button>

              {showHint && (
                <p className="rounded-xl border border-[var(--app-border)] bg-[var(--app-warm-soft)] p-3 text-xs text-[var(--app-text)]">
                  {activeBotStep.hints.join(' ')}
                </p>
              )}

              <div className="flex flex-wrap gap-2">
                {activeBotStep.quickReplies.map((qr) => (
                  <button
                    key={qr}
                    type="button"
                    onClick={() => handleBotReply(qr)}
                    className="rounded-xl border border-[var(--app-border)] bg-[var(--app-accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--app-accent-text)]"
                  >
                    {qr}
                  </button>
                ))}
              </div>

              <form onSubmit={handleRolePlaySubmit} className="flex gap-2">
                <input
                  type="text"
                  aria-label="Course role-play German reply"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Type your German reply..."
                  className="flex-1 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-3.5 py-2 text-sm text-[var(--app-text)] focus:border-[var(--app-accent)] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!replyText.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--app-accent)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Send
                </button>
              </form>
            </div>
          ) : null}
        </section>
      )}

      {/* ==================== STEP 4: CHECKPOINT QUIZ ==================== */}
      {!loading && !loadError && activeStep === 'quiz' && (
        <section className="space-y-5 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--app-border)] pb-3">
            <div>
              <h3 className="text-lg font-bold text-[var(--app-text)]">
                Module Checkpoint Quiz
              </h3>
              <p className="text-xs text-[var(--app-text-muted)]">
                Answer {checkpointQuiz.length} quick questions to complete {module.title}
              </p>
            </div>
            <Link
              to={`/quizzes?mode=${module.quizModeHint}&cefr=${module.cefr}`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--app-accent-text)] hover:underline"
            >
              Open full Quizzes
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>

          {quizDone ? (
            <div className="space-y-4 rounded-2xl border border-[var(--das-border)] bg-[var(--das-bg)] p-6 text-center">
              <Sparkles className="mx-auto h-7 w-7 text-[var(--das-text)]" aria-hidden="true" />
              <h4 className="text-lg font-bold text-[var(--das-text)]">
                Checkpoint Complete! Score: {quizScore} / {checkpointQuiz.length}
              </h4>
              <div className="flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setQuizIdx(0);
                    setQuizPicked(null);
                    setQuizClozeInput('');
                    setQuizScore(0);
                    setQuizDone(false);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-4 py-2 text-xs font-semibold text-[var(--app-text)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Retry Checkpoint
                </button>

                {nextModule ? (
                  <button
                    type="button"
                    onClick={() => {
                      markDone(quizDoneId);
                      onSelectNextModule(nextModule);
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-[var(--app-accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--app-accent-hover)]"
                  >
                    Complete Module → Next: {nextModule.title}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      markDone(quizDoneId);
                      onBack();
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-[var(--app-accent)] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Finish Track &amp; Return to Modules
                  </button>
                )}
              </div>
            </div>
          ) : activeQuestion ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--app-text-muted)]">
                <span>
                  Question {quizIdx + 1} of {checkpointQuiz.length}
                </span>
                <span>Score: {quizScore}</span>
              </div>

              <p className="text-base font-bold text-[var(--app-text)]">
                {activeQuestion.prompt}
              </p>

              {activeQuestion.options && activeQuestion.options.length > 0 ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  {activeQuestion.options.map((opt) => {
                    const answered = quizPicked !== null;
                    const isAns = opt === activeQuestion.answer;
                    const isPick = opt === quizPicked;
                    let cls =
                      'border-[var(--app-border)] bg-[var(--app-surface-alt)] text-[var(--app-text)] hover:border-[var(--app-accent)]';
                    if (answered) {
                      if (isAns) {
                        cls = 'border-[var(--das-border)] bg-[var(--das-bg)] text-[var(--das-text)]';
                      } else if (isPick) {
                        cls = 'border-[var(--die-border)] bg-[var(--die-bg)] text-[var(--die-text)]';
                      } else {
                        cls = 'border-[var(--app-border)] bg-[var(--app-surface-alt)] opacity-55';
                      }
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={answered}
                        onClick={() => submitOptionQuiz(opt)}
                        className={`rounded-xl border px-4 py-2.5 text-left text-sm font-semibold ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <form onSubmit={submitClozeQuiz} className="flex gap-2">
                  <input
                    type="text"
                    aria-label="Checkpoint quiz answer"
                    disabled={quizPicked !== null}
                    value={quizClozeInput}
                    onChange={(e) => setQuizClozeInput(e.target.value)}
                    placeholder="Type answer..."
                    className="flex-1 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-3.5 py-2 text-sm text-[var(--app-text)]"
                  />
                  <button
                    type="submit"
                    disabled={quizPicked !== null || !quizClozeInput.trim()}
                    className="rounded-xl bg-[var(--app-accent)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    Check
                  </button>
                </form>
              )}

              {quizPicked !== null && (
                <div className="space-y-3 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] p-3.5 text-xs">
                  <div className="flex items-start gap-2">
                    {quizPicked.toLowerCase() === activeQuestion.answer.toLowerCase() ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--das-text)]" />
                    ) : (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--die-text)]" />
                    )}
                    <p className="text-[var(--app-text)]">
                      <strong>
                        {quizPicked.toLowerCase() === activeQuestion.answer.toLowerCase()
                          ? 'Richtig! '
                          : `Correct answer: ${activeQuestion.answer}. `}
                      </strong>
                      {activeQuestion.explanation}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={advanceQuizQuestion}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--app-accent)] px-4 py-2 text-xs font-semibold text-white"
                  >
                    {quizIdx + 1 >= checkpointQuiz.length ? 'Finish Checkpoint' : 'Next Question'}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          ) : null}
        </section>
      )}
    </div>
  );
}
