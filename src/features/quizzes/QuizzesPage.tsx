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
import { useAppState } from '../../app/AppStateContext';
import { getArticleBadgeClasses } from '../../lib/articleStyle';
import { CEFR_LEVELS, getCefrBadgeClasses, type CefrFilter } from '../../lib/cefrStyle';
import { speakGerman } from '../../lib/tts';
import { loadQuizzes } from '../../lib/vocabData';
import type { QuizItem, QuizKind } from '../../types/content';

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
  const [allQuizzes, setAllQuizzes] = useState<QuizItem[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [mode, setMode] = useState<QuizModeFilter>('article');
  const [cefrFilter, setCefrFilter] = useState<CefrFilter>('all');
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

  // Initialize round whenever pool or roundLength changes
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

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Quizzes &amp; Fill-in-the-Blanks
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Practice der/die/das articles, cloze sentences, and C1–C2 grammar transformations.
        </p>
      </header>

      {/* Mode, Level, Length Controls */}
      <section className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-xs dark:border-slate-700 dark:bg-[#1E293B]">
        <div role="group" aria-label="Quiz modes" className="flex flex-wrap gap-2">
          {MODE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setMode(opt.id)}
              aria-pressed={mode === opt.id}
              className={[
                'rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm',
                mode === opt.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-stone-100 text-slate-700 hover:bg-stone-200 dark:bg-slate-800 dark:text-slate-200',
              ].join(' ')}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="group" aria-label="CEFR level filters" className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Level:
            </span>
            <button
              type="button"
              onClick={() => setCefrFilter('all')}
              aria-pressed={cefrFilter === 'all'}
              className={[
                'rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors',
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
                  'rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors',
                  cefrFilter === lvl
                    ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900'
                    : 'bg-stone-100 text-slate-700 hover:bg-stone-200 dark:bg-slate-800 dark:text-slate-300',
                ].join(' ')}
              >
                {lvl}
              </button>
            ))}
          </div>

          <div role="group" aria-label="Round length" className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Questions:
            </span>
            {ROUND_LENGTHS.map((len) => (
              <button
                key={len}
                type="button"
                onClick={() => setRoundLength(len)}
                aria-pressed={roundLength === len}
                className={[
                  'rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors',
                  roundLength === len
                    ? 'bg-teal-600 text-white'
                    : 'bg-stone-100 text-slate-700 hover:bg-stone-200 dark:bg-slate-800 dark:text-slate-300',
                ].join(' ')}
              >
                {len}
              </button>
            ))}
          </div>
        </div>
      </section>

      {status === 'loading' && (
        <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-slate-600 dark:border-slate-700 dark:bg-[#1E293B] dark:text-slate-300">
          Loading quiz bank...
        </div>
      )}

      {status === 'error' && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center dark:border-rose-900/60 dark:bg-rose-950/30"
        >
          <p className="text-sm font-semibold text-rose-900 dark:text-rose-200">
            {errorMsg ?? 'Could not load quizzes.'}
          </p>
          <button
            type="button"
            onClick={fetchQuizData}
            className="mt-3 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {/* Empty Filter State */}
      {status === 'ready' && filteredPool.length === 0 && (
        <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center shadow-xs dark:border-slate-700 dark:bg-[#1E293B]">
          <HelpCircle className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
            No questions match this mode &amp; CEFR level
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Try switching to Mixed mode or choosing another CEFR level.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset filters
          </button>
        </div>
      )}

      {/* Summary Screen */}
      {status === 'ready' && roundComplete && roundQuestions.length > 0 && (
        <section className="space-y-5 rounded-2xl border border-stone-200 bg-white p-8 shadow-xs dark:border-slate-700 dark:bg-[#1E293B]">
          <div className="text-center">
            <Trophy className="mx-auto h-11 w-11 text-amber-500" aria-hidden="true" />
            <h2 className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
              Round Complete!
            </h2>
            <p className="mt-1 text-lg font-semibold text-indigo-700 dark:text-indigo-300">
              Score: {score} / {roundQuestions.length} (
              {Math.round((score / roundQuestions.length) * 100)}%)
            </p>
          </div>

          {missedItems.length > 0 && (
            <div className="space-y-2 border-t border-stone-200 pt-4 dark:border-slate-700">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Missed Items ({missedItems.length})
              </h3>
              <ul className="space-y-2 text-xs">
                {missedItems.map((m) => (
                  <li
                    key={m.id}
                    className="rounded-xl bg-rose-50/70 p-3 dark:bg-rose-950/30"
                  >
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {m.prompt} → <span className="text-emerald-700 dark:text-emerald-300">{m.answer}</span>
                    </p>
                    <p className="mt-0.5 text-slate-600 dark:text-slate-300">
                      {m.explanation}
                    </p>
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
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              New Round
            </button>
          </div>
        </section>
      )}

      {/* Active Question Card */}
      {status === 'ready' && !roundComplete && currentQuestion && (
        <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs dark:border-slate-700 dark:bg-[#1E293B]">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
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
                <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {currentQuestion.category}
                </span>
              )}
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
                Score: {score}
              </span>
            </div>
          </div>

          <div className="mt-5 flex items-start justify-between gap-3">
            <h2 className="text-xl font-bold leading-snug text-slate-900 dark:text-white">
              {currentQuestion.prompt}
            </h2>
            <button
              type="button"
              aria-label="Speak question"
              onClick={() => speakGerman(currentQuestion.prompt.replace(/_____/g, currentQuestion.answer), state.settings)}
              className="shrink-0 rounded-lg border border-stone-200 p-2 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-600 dark:text-slate-300"
            >
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {currentQuestion.hint && (
            <div className="mt-3">
              {!showHint && !submitted ? (
                <button
                  type="button"
                  onClick={() => setShowHint(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 hover:underline dark:text-amber-300"
                >
                  <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                  Show Hint
                </button>
              ) : (
                <p className="text-xs font-medium text-amber-800 dark:text-amber-300">
                  Hint: {currentQuestion.hint}
                </p>
              )}
            </div>
          )}

          {/* Article Blitz Options */}
          {currentQuestion.type === 'article' && (
            <div className="mt-6 grid grid-cols-3 gap-3">
              {(['der', 'die', 'das'] as const).map((art) => {
                const isAnswer = currentQuestion.answer === art;
                const isPicked = selectedOption === art;
                let extraClass = getArticleBadgeClasses(art);
                if (submitted) {
                  if (isAnswer) {
                    extraClass =
                      'border-emerald-500 bg-emerald-100 text-emerald-900 ring-2 ring-emerald-500 dark:bg-emerald-950 dark:text-emerald-200';
                  } else if (isPicked) {
                    extraClass =
                      'border-rose-500 bg-rose-100 text-rose-900 ring-2 ring-rose-500 dark:bg-rose-950 dark:text-rose-200';
                  } else {
                    extraClass = 'border-stone-200 bg-stone-50 text-slate-400 dark:border-slate-700 dark:bg-slate-800';
                  }
                }

                return (
                  <button
                    key={art}
                    type="button"
                    disabled={submitted}
                    onClick={() => submitAnswer(art)}
                    className={`rounded-xl border py-3.5 text-base font-bold transition-all disabled:cursor-default ${extraClass}`}
                  >
                    {art}
                  </button>
                );
              })}
            </div>
          )}

          {/* Multiple Choice Options */}
          {currentQuestion.type === 'mcq' && currentQuestion.options && (
            <div className="mt-6 space-y-2.5">
              {currentQuestion.options.map((opt) => {
                const isAnswer = currentQuestion.answer === opt;
                const isPicked = selectedOption === opt;
                let btnCls =
                  'border-stone-200 bg-stone-50/60 text-slate-800 hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100';
                if (submitted) {
                  if (isAnswer) {
                    btnCls =
                      'border-emerald-500 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-200';
                  } else if (isPicked) {
                    btnCls =
                      'border-rose-500 bg-rose-50 text-rose-900 ring-1 ring-rose-500 dark:bg-rose-950/60 dark:text-rose-200';
                  } else {
                    btnCls =
                      'border-stone-200 bg-stone-50 text-slate-400 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-500';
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

          {/* Cloze Input */}
          {currentQuestion.type === 'cloze' && (
            <form onSubmit={handleClozeSubmit} className="mt-6 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                aria-label="Fill in the blank answer"
                placeholder="Type the missing German word..."
                value={clozeInput}
                onChange={(e) => setClozeInput(e.target.value)}
                readOnly={submitted}
                className="flex-1 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none read-only:bg-stone-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:read-only:bg-slate-900"
              />
              {!submitted && (
                <button
                  type="submit"
                  disabled={!clozeInput.trim()}
                  className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Check
                </button>
              )}
            </form>
          )}

          {/* Instant Feedback */}
          {submitted && (
            <div
              role="status"
              className={[
                'mt-5 rounded-xl border p-4 text-sm',
                isCorrect
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-100'
                  : 'border-rose-200 bg-rose-50 text-rose-950 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-100',
              ].join(' ')}
            >
              <div className="flex items-start gap-2">
                {isCorrect ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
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
                  <p className="text-[11px] opacity-70">
                    Source: {currentQuestion.sourceRef}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-700"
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
