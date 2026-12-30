import {
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAppState } from '../../app/AppStateContext';
import { CollapsibleFilters } from '../../components/ui/CollapsibleFilters';
import { getArticleBadgeClasses } from '../../lib/articleStyle';
import { CEFR_LEVELS, getCefrBadgeClasses, type CefrFilter } from '../../lib/cefrStyle';
import { speakGerman } from '../../lib/tts';
import { loadQuizzes } from '../../lib/vocabData';
import type { CefrLevel, QuizItem, QuizKind } from '../../types/content';

type QuizModeFilter = 'all' | QuizKind;

const MODE_OPTIONS: Array<{ id: QuizModeFilter; label: string }> = [
  { id: 'article', label: 'Article Blitz (der/die/das)' },
  { id: 'cloze', label: 'Fill-in-the-Blank' },
  { id: 'mcq', label: 'Multiple Choice' },
  { id: 'all', label: 'Mixed' },
];

const ROUND_LENGTHS = [5, 10, 20] as const;

function sampleQuestions(pool: QuizItem[], count: number): QuizItem[] {
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(count, copy.length));
}

export function QuizzesPage() {
  const { state, recordQuizResult } = useAppState();
  const [searchParams] = useSearchParams();

  const [allQuizzes, setAllQuizzes] = useState<QuizItem[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [mode, setMode] = useState<QuizModeFilter>(() => {
    const m = searchParams.get('mode');
    return MODE_OPTIONS.some((o) => o.id === m) ? (m as QuizModeFilter) : 'article';
  });
  const [cefrFilter, setCefrFilter] = useState<CefrFilter>(() => {
    const c = searchParams.get('cefr');
    return CEFR_LEVELS.includes(c as CefrLevel) ? (c as CefrLevel) : 'all';
  });
  const [roundLength, setRoundLength] = useState<number>(10);

  const [roundQuestions, setRoundQuestions] = useState<QuizItem[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [clozeInput, setClozeInput] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [showHint, setShowHint] = useState(false);

  const [score, setScore] = useState(0);
  const [missedItems, setMissedItems] = useState<QuizItem[]>([]);
  const [roundComplete, setRoundComplete] = useState(false);

  const fetchQuizData = useCallback(() => {
    setStatus('loading');
    setErrorMsg(null);
    loadQuizzes()
      .then((data) => {
        setAllQuizzes(data);
        setStatus('ready');
      })
      .catch((err: unknown) => {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to load quizzes.');
        setStatus('error');
      });
  }, []);

  useEffect(() => {
    fetchQuizData();
  }, [fetchQuizData]);

  const filteredPool = useMemo(
    () =>
      allQuizzes.filter((q) => {
        if (mode !== 'all' && q.type !== mode) return false;
        if (cefrFilter !== 'all' && q.cefr !== cefrFilter) return false;
        return true;
      }),
    [allQuizzes, mode, cefrFilter],
  );

  const startNewRound = useCallback(
    (customPool?: QuizItem[]) => {
      const source = customPool ?? filteredPool;
      const picked = customPool ? customPool : sampleQuestions(source, roundLength);
      setRoundQuestions(picked);
      setCurrentIdx(0);
      setSelectedOption(null);
      setClozeInput('');
      setSubmitted(false);
      setIsCorrect(false);
      setShowHint(false);
      setScore(0);
      setMissedItems([]);
      setRoundComplete(false);
    },
    [filteredPool, roundLength],
  );

  useEffect(() => {
    if (status === 'ready') {
      startNewRound();
    }
  }, [status, startNewRound]);

  const currentQuestion = roundQuestions[currentIdx] ?? null;

  const submitAnswer = (rawUserAnswer: string) => {
    if (!currentQuestion || submitted) return;
    const normalizedUser = rawUserAnswer.trim().toLowerCase();
    const normalizedAnswer = currentQuestion.answer.trim().toLowerCase();
    const correct = normalizedUser.length > 0 && normalizedUser === normalizedAnswer;

    setSelectedOption(rawUserAnswer);
    setSubmitted(true);
    setIsCorrect(correct);

    if (correct) {
      setScore((s) => s + 1);
    } else {
      setMissedItems((prev) => [...prev, currentQuestion]);
    }
  };

  const handleClozeSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!clozeInput.trim() || submitted) return;
    submitAnswer(clozeInput);
  };

  const handleNext = () => {
    if (currentIdx + 1 >= roundQuestions.length) {
      setRoundComplete(true);
      const effectiveMode =
        mode === 'all' ? (roundQuestions[0]?.type ?? 'mcq') : mode;
      recordQuizResult({
        mode: effectiveMode,
        score,
        total: roundQuestions.length,
      });
      return;
    }

    setCurrentIdx((i) => i + 1);
    setSelectedOption(null);
    setClozeInput('');
    setSubmitted(false);
    setIsCorrect(false);
    setShowHint(false);
  };

  const handleResetFilters = () => {
    setMode('article');
    setCefrFilter('all');
    setRoundLength(10);
  };

  const modeLabel = MODE_OPTIONS.find((m) => m.id === mode)?.label ?? mode;
  const activeCount = (mode !== 'article' ? 1 : 0) + (cefrFilter !== 'all' ? 1 : 0) + (roundLength !== 10 ? 1 : 0);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--app-text)]">
          Quizzes &amp; Fill-in-the-Blanks
        </h1>
        <p className="mt-1 text-sm text-[var(--app-text-muted)]">
          Practice der/die/das articles, cloze sentences, and C1–C2 grammar drills.
        </p>
      </header>

      <CollapsibleFilters
        label="Quiz Mode & Level"
        summary={`${modeLabel} · ${cefrFilter === 'all' ? 'All levels' : cefrFilter} · ${roundLength} Qs`}
        activeCount={activeCount}
        onReset={handleResetFilters}
      >
        <div role="group" aria-label="Quiz modes" className="flex flex-wrap gap-1.5">
          {MODE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setMode(opt.id)}
              aria-pressed={mode === opt.id}
              className={[
                'rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors',
                mode === opt.id
                  ? 'bg-[var(--app-accent)] text-white'
                  : 'bg-[var(--app-surface-alt)] text-[var(--app-text)]',
              ].join(' ')}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="group" aria-label="CEFR level filters" className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-semibold text-[var(--app-text-muted)]">Level:</span>
            <button
              type="button"
              onClick={() => setCefrFilter('all')}
              aria-pressed={cefrFilter === 'all'}
              className={[
                'rounded-lg px-2.5 py-1 text-xs font-semibold',
                cefrFilter === 'all'
                  ? 'bg-[var(--app-accent)] text-white'
                  : 'bg-[var(--app-surface-alt)] text-[var(--app-text)]',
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
                    ? 'bg-[var(--app-accent)] text-white'
                    : 'bg-[var(--app-surface-alt)] text-[var(--app-text)]',
                ].join(' ')}
              >
                {lvl}
              </button>
            ))}
          </div>

          <div role="group" aria-label="Round length" className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-[var(--app-text-muted)]">Questions:</span>
            {ROUND_LENGTHS.map((len) => (
              <button
                key={len}
                type="button"
                onClick={() => setRoundLength(len)}
                aria-pressed={roundLength === len}
                className={[
                  'rounded-lg px-2.5 py-1 text-xs font-semibold',
                  roundLength === len
                    ? 'bg-[var(--app-accent)] text-white'
                    : 'bg-[var(--app-surface-alt)] text-[var(--app-text)]',
                ].join(' ')}
              >
                {len}
              </button>
            ))}
          </div>
        </div>
      </CollapsibleFilters>

      {status === 'loading' && (
        <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-10 text-center text-sm text-[var(--app-text-muted)]">
          Loading quiz bank...
        </div>
      )}

      {status === 'error' && (
        <div
          role="alert"
          className="rounded-2xl border border-[var(--die-border)] bg-[var(--die-bg)] p-6 text-center text-[var(--die-text)]"
        >
          <p className="text-sm font-semibold">{errorMsg ?? 'Could not load quizzes.'}</p>
          <button
            type="button"
            onClick={fetchQuizData}
            className="mt-3 inline-flex items-center gap-2 rounded-xl bg-[var(--app-accent)] px-4 py-2 text-sm font-semibold text-white"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {status === 'ready' && filteredPool.length === 0 && (
        <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-10 text-center shadow-xs">
          <HelpCircle className="mx-auto h-10 w-10 text-[var(--app-text-muted)]" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-bold text-[var(--app-text)]">
            No questions match this mode &amp; CEFR level
          </h2>
          <p className="mt-1 text-sm text-[var(--app-text-muted)]">
            Try switching to Mixed mode or choosing another CEFR level.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[var(--app-accent)] px-4 py-2.5 text-sm font-semibold text-white"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset filters
          </button>
        </div>
      )}

      {status === 'ready' && roundComplete && roundQuestions.length > 0 && (
        <section className="space-y-5 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-8 shadow-xs">
          <div className="text-center">
            <Trophy className="mx-auto h-11 w-11 text-[var(--app-warm)]" aria-hidden="true" />
            <h2 className="mt-3 text-2xl font-bold text-[var(--app-text)]">Round Complete!</h2>
            <p className="mt-1 text-lg font-semibold text-[var(--app-accent-text)]">
              Score: {score} / {roundQuestions.length} (
              {Math.round((score / roundQuestions.length) * 100)}%)
            </p>
          </div>

          {missedItems.length > 0 && (
            <div className="space-y-2 border-t border-[var(--app-border)] pt-4">
              <h3 className="text-sm font-bold text-[var(--app-text)]">
                Missed Items ({missedItems.length})
              </h3>
              <ul className="space-y-2 text-xs">
                {missedItems.map((m) => (
                  <li
                    key={m.id}
                    className="rounded-xl border border-[var(--die-border)] bg-[var(--die-bg)] p-3 text-[var(--app-text)]"
                  >
                    <p className="font-semibold">
                      {m.prompt} → <span className="text-[var(--das-text)]">{m.answer}</span>
                    </p>
                    <p className="mt-0.5 text-[var(--app-text-muted)]">{m.explanation}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            {missedItems.length > 0 && (
              <button
                type="button"
                onClick={() => startNewRound(missedItems)}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-700"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Retry missed items ({missedItems.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => startNewRound()}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--app-accent)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--app-accent-hover)]"
            >
              New Round
            </button>
          </div>
        </section>
      )}

      {/* Active Quiz Question */}
      {status === 'ready' && !roundComplete && currentQuestion && (
        <section className="rounded-3xl border border-[var(--app-border)] bg-[var(--app-surface)] p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[var(--app-text-muted)]">
            <span>
              Question {currentIdx + 1} of {roundQuestions.length}
            </span>
            <div className="flex items-center gap-2">
              <span
                className={`rounded-full border px-2.5 py-0.5 font-bold ${getCefrBadgeClasses(currentQuestion.cefr)}`}
              >
                {currentQuestion.cefr}
              </span>
              {currentQuestion.category && (
                <span className="rounded-full bg-[var(--app-surface-alt)] px-2.5 py-0.5 text-[var(--app-text)]">
                  {currentQuestion.category}
                </span>
              )}
              <span className="rounded-full bg-[var(--app-accent-soft)] px-2.5 py-0.5 text-[var(--app-accent-text)]">
                Score: {score}
              </span>
            </div>
          </div>

          <div className="mt-6 flex items-start justify-between gap-3">
            <h2 className="text-xl font-bold leading-snug text-[var(--app-text)] sm:text-2xl">
              {currentQuestion.prompt}
            </h2>
            <button
              type="button"
              aria-label="Speak question"
              onClick={() =>
                speakGerman(
                  currentQuestion.prompt.replace(/_____/g, currentQuestion.answer),
                  state.settings,
                )
              }
              className="shrink-0 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] p-2 text-[var(--app-text)] hover:opacity-85"
            >
              <Volume2 className="h-4 w-4 text-[var(--app-accent)]" aria-hidden="true" />
            </button>
          </div>

          {currentQuestion.hint && (
            <div className="mt-3">
              {!showHint && !submitted ? (
                <button
                  type="button"
                  onClick={() => setShowHint(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--app-warm)] hover:underline"
                >
                  <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                  Show Hint
                </button>
              ) : (
                <p className="text-xs font-medium text-[var(--app-warm)]">
                  Hint: {currentQuestion.hint}
                </p>
              )}
            </div>
          )}

          {currentQuestion.type === 'article' && (
            <div className="mt-6 grid grid-cols-3 gap-3">
              {(['der', 'die', 'das'] as const).map((art) => {
                const isAnswer = currentQuestion.answer === art;
                const isPicked = selectedOption === art;
                let extraClass = getArticleBadgeClasses(art);
                if (submitted) {
                  if (isAnswer) {
                    extraClass =
                      'border-[var(--das-border)] bg-[var(--das-bg)] text-[var(--das-text)] ring-2 ring-[var(--das-text)]';
                  } else if (isPicked) {
                    extraClass =
                      'border-[var(--die-border)] bg-[var(--die-bg)] text-[var(--die-text)] ring-2 ring-[var(--die-text)]';
                  } else {
                    extraClass =
                      'border-[var(--app-border)] bg-[var(--app-surface-alt)] text-[var(--app-text-muted)] opacity-60';
                  }
                }

                return (
                  <button
                    key={art}
                    type="button"
                    disabled={submitted}
                    onClick={() => submitAnswer(art)}
                    className={`rounded-xl border py-4 text-base font-bold transition-all disabled:cursor-default ${extraClass}`}
                  >
                    {art}
                  </button>
                );
              })}
            </div>
          )}

          {currentQuestion.type === 'mcq' && currentQuestion.options && (
            <div className="mt-6 space-y-2.5">
              {currentQuestion.options.map((opt) => {
                const isAnswer = currentQuestion.answer === opt;
                const isPicked = selectedOption === opt;
                let btnCls =
                  'border-[var(--app-border)] bg-[var(--app-surface-alt)] text-[var(--app-text)] hover:border-[var(--app-accent)]';
                if (submitted) {
                  if (isAnswer) {
                    btnCls =
                      'border-[var(--das-border)] bg-[var(--das-bg)] text-[var(--das-text)] ring-1 ring-[var(--das-text)]';
                  } else if (isPicked) {
                    btnCls =
                      'border-[var(--die-border)] bg-[var(--die-bg)] text-[var(--die-text)] ring-1 ring-[var(--die-text)]';
                  } else {
                    btnCls =
                      'border-[var(--app-border)] bg-[var(--app-surface-alt)] text-[var(--app-text-muted)] opacity-60';
                  }
                }

                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={submitted}
                    onClick={() => submitAnswer(opt)}
                    className={`w-full rounded-xl border px-4 py-3 text-left text-sm font-semibold transition-colors disabled:cursor-default ${btnCls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          )}

          {currentQuestion.type === 'cloze' && (
            <form onSubmit={handleClozeSubmit} className="mt-6 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                aria-label="Fill in the blank answer"
                placeholder="Type the missing German word..."
                value={clozeInput}
                onChange={(e) => setClozeInput(e.target.value)}
                readOnly={submitted}
                className="flex-1 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-4 py-2.5 text-sm text-[var(--app-text)] focus:border-[var(--app-accent)] focus:outline-none read-only:bg-[var(--app-surface-alt)]"
              />
              {!submitted && (
                <button
                  type="submit"
                  disabled={!clozeInput.trim()}
                  className="rounded-xl bg-[var(--app-accent)] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--app-accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Check
                </button>
              )}
            </form>
          )}

          {submitted && (
            <div
              role="status"
              className={[
                'mt-5 rounded-xl border p-4 text-sm',
                isCorrect
                  ? 'border-[var(--das-border)] bg-[var(--das-bg)] text-[var(--das-text)]'
                  : 'border-[var(--die-border)] bg-[var(--die-bg)] text-[var(--die-text)]',
              ].join(' ')}
            >
              <div className="flex items-start gap-2">
                {isCorrect ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <div className="space-y-1">
                  <p className="font-bold">
                    {isCorrect
                      ? 'Richtig!'
                      : `Incorrect — Correct answer: ${currentQuestion.answer}`}
                  </p>
                  <p className="text-xs leading-relaxed opacity-90">
                    {currentQuestion.explanation}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--app-accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--app-accent-hover)]"
                >
                  {currentIdx + 1 >= roundQuestions.length ? 'See Summary' : 'Next Question'}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
