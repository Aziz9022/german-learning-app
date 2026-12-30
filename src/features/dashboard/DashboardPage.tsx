import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Flame,
  HelpCircle,
  Layers,
  Search,
  Sparkles,
  Target,
  Volume2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppState } from '../../app/AppStateContext';
import { assetUrl } from '../../lib/assets';
import { speakGerman } from '../../lib/tts';
import type { DataQaReport } from '../../types/content';

export function DashboardPage() {
  const { state } = useAppState();
  const [corpusTotals, setCorpusTotals] = useState<DataQaReport['totals'] | null>(null);
  const [corpusStatus, setCorpusStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [ttsMessage, setTtsMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(assetUrl('data/data-qa-report.json'))
      .then((res) => {
        if (!res.ok) throw new Error('Unable to load dataset summary');
        return res.json() as Promise<DataQaReport>;
      })
      .then((report) => {
        if (active) {
          setCorpusTotals(report.totals);
          setCorpusStatus('ready');
        }
      })
      .catch(() => {
        if (active) {
          setCorpusStatus('error');
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const totalQuizQuestions = state.stats.quizHistory.reduce((acc, q) => acc + q.total, 0);
  const totalQuizCorrect = state.stats.quizHistory.reduce((acc, q) => acc + q.score, 0);
  const quizAccuracy =
    totalQuizQuestions > 0 ? Math.round((totalQuizCorrect / totalQuizQuestions) * 100) : null;

  const isFreshUser =
    state.stats.totalReviewed === 0 &&
    state.completedLessons.length === 0 &&
    state.stats.quizHistory.length === 0;

  const handleSampleGreeting = () => {
    setTtsMessage(null);
    speakGerman('Hallo! Schön, dass du heute Deutsch lernst.', state.settings, {
      onError: (msg) => setTtsMessage(msg),
    });
  };

  return (
    <div className="space-y-6">
      {/* Warm Welcome Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-stone-200/90 bg-gradient-to-br from-white via-amber-50/40 to-indigo-50/60 p-6 shadow-sm dark:border-slate-700 dark:from-[#1E293B] dark:via-slate-800 dark:to-indigo-950/40 sm:p-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl">
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-teal-100 px-3 py-1 text-xs font-semibold text-teal-900 dark:bg-teal-950/70 dark:text-teal-200">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Willkommen zurück!
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Your Personal German Study Studio
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
              {corpusStatus === 'ready' && corpusTotals
                ? `${corpusTotals.vocabEntries.toLocaleString()} vocabulary entries, ${corpusTotals.lessonsIndexed.toLocaleString()} grammar & course lessons, and ${corpusTotals.quizzesGenerated.toLocaleString()} interactive drills ready offline in your browser.`
                : corpusStatus === 'error'
                  ? 'Study German vocabulary, grammar, quizzes, and pronunciation right in your browser.'
                  : 'Loading your German study library...'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleSampleGreeting}
              className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-xs transition-colors hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <Volume2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              Hear Greeting
            </button>
            <Link
              to="/flashcards"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              Start First Sprint
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {ttsMessage && (
          <p role="status" className="mt-3 text-xs font-medium text-amber-800 dark:text-amber-300">
            {ttsMessage}{' '}
            <Link to="/settings" className="underline">
              Check Voice Settings
            </Link>
            .
          </p>
        )}

        {/* Article Color Key */}
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-stone-200/70 pt-4 text-xs font-semibold dark:border-slate-700/70">
          <span className="text-slate-500 dark:text-slate-400">Article Colors:</span>
          <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-blue-800 dark:bg-blue-950/70 dark:text-blue-200">
            der · maskulin
          </span>
          <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-rose-800 dark:bg-rose-950/70 dark:text-rose-200">
            die · feminin / Plural
          </span>
          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200">
            das · neutral
          </span>
        </div>
      </section>

      {/* Real Stats Grid */}
      <section aria-label="Study statistics" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs dark:border-slate-700 dark:bg-[#1E293B]">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            <span>Daily Streak</span>
            <Flame className="h-4 w-4 text-amber-500" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {state.stats.streakDays} {state.stats.streakDays === 1 ? 'day' : 'days'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {state.stats.lastActiveDate ? `Last active ${state.stats.lastActiveDate}` : 'No sessions yet'}
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs dark:border-slate-700 dark:bg-[#1E293B]">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            <span>Cards Reviewed</span>
            <Layers className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {state.stats.totalReviewed}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Daily goal: {state.settings.dailyGoal} cards
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs dark:border-slate-700 dark:bg-[#1E293B]">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            <span>Lessons Done</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {state.completedLessons.length}
            {corpusTotals ? (
              <span className="text-sm font-normal text-slate-500 dark:text-slate-400">
                {' '}
                / {corpusTotals.lessonsIndexed}
              </span>
            ) : null}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {state.bookmarks.length} bookmarked
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs dark:border-slate-700 dark:bg-[#1E293B]">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            <span>Quiz Accuracy</span>
            <Target className="h-4 w-4 text-rose-600 dark:text-rose-400" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {quizAccuracy !== null ? `${quizAccuracy}%` : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {state.stats.quizHistory.length > 0
              ? `${state.stats.quizHistory.length} rounds completed`
              : 'Complete a quiz to track'}
          </p>
        </div>
      </section>

      {/* Onboarding Empty State */}
      {isFreshUser && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6 dark:border-amber-900/60 dark:bg-amber-950/25">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Ready to begin? Pick your first activity
          </h2>
          <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
            All your progress stays locally on this device, and you can export or restore a JSON
            backup anytime in Settings. First, try testing your German voice in Settings so
            pronunciation works smoothly across cards and lessons.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              to="/settings"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-amber-700"
            >
              <Volume2 className="h-4 w-4" aria-hidden="true" />
              Configure German Voice
            </Link>
            <Link
              to="/flashcards"
              className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-white px-4 py-2 text-sm font-semibold text-amber-900 transition-colors hover:bg-amber-50 dark:border-amber-700 dark:bg-slate-800 dark:text-amber-200"
            >
              Start First Sprint
            </Link>
          </div>
        </section>
      )}

      {/* Quick Actions */}
      <section aria-label="Quick study modes">
        <h2 className="mb-3 text-base font-bold text-slate-900 dark:text-white">
          Study Modules
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            to="/flashcards"
            className="group rounded-2xl border border-stone-200 bg-white p-5 shadow-xs transition-all hover:border-indigo-300 hover:shadow-md dark:border-slate-700 dark:bg-[#1E293B] dark:hover:border-indigo-500"
          >
            <Layers className="h-6 w-6 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <h3 className="mt-3 font-semibold text-slate-900 group-hover:text-indigo-700 dark:text-white dark:group-hover:text-indigo-300">
              Flashcard Sprint
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Spaced-repetition decks across Nouns, Verbs, Adjectives, and Compounds.
            </p>
          </Link>

          <Link
            to="/grammar"
            className="group rounded-2xl border border-stone-200 bg-white p-5 shadow-xs transition-all hover:border-teal-300 hover:shadow-md dark:border-slate-700 dark:bg-[#1E293B] dark:hover:border-teal-500"
          >
            <BookOpen className="h-6 w-6 text-teal-600 dark:text-teal-400" aria-hidden="true" />
            <h3 className="mt-3 font-semibold text-slate-900 group-hover:text-teal-700 dark:text-white dark:group-hover:text-teal-300">
              Continue Grammar
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Read 446 cleaned lessons, reading stories, tables, and visual diagrams.
            </p>
          </Link>

          <Link
            to="/quizzes"
            className="group rounded-2xl border border-stone-200 bg-white p-5 shadow-xs transition-all hover:border-rose-300 hover:shadow-md dark:border-slate-700 dark:bg-[#1E293B] dark:hover:border-rose-500"
          >
            <HelpCircle className="h-6 w-6 text-rose-600 dark:text-rose-400" aria-hidden="true" />
            <h3 className="mt-3 font-semibold text-slate-900 group-hover:text-rose-700 dark:text-white dark:group-hover:text-rose-300">
              Article Blitz
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Test der / die / das instincts, cloze sentences, and multiple-choice drills.
            </p>
          </Link>

          <Link
            to="/dictionary"
            className="group rounded-2xl border border-stone-200 bg-white p-5 shadow-xs transition-all hover:border-amber-300 hover:shadow-md dark:border-slate-700 dark:bg-[#1E293B] dark:hover:border-amber-500"
          >
            <Search className="h-6 w-6 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <h3 className="mt-3 font-semibold text-slate-900 group-hover:text-amber-700 dark:text-white dark:group-hover:text-amber-300">
              Internal Dictionary
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Search 2,598 entries with gender filters, audio, and Wiktionary/DWDS links.
            </p>
          </Link>
        </div>
      </section>
    </div>
  );
}
