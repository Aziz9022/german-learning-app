import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Flame,
  HelpCircle,
  Layers,
  MessageSquare,
  Search,
  Sparkles,
  Target,
  Volume2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppState } from '../../app/AppStateContext';
import { InfoPopover } from '../../components/ui/InfoPopover';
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
      {/* Calm, Focused Welcome Hero */}
      <section className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-6 shadow-xs sm:p-7">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl">
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--app-accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--app-accent-text)]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Willkommen zurück!
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--app-text)] sm:text-3xl">
              German Learning App
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[var(--app-text-muted)] sm:text-base">
              {corpusStatus === 'ready' && corpusTotals
                ? `${corpusTotals.vocabEntries.toLocaleString()} A1–C2 vocabulary & phrase entries, ${corpusTotals.grammarUnitsGenerated} interactive grammar units, and ${corpusTotals.botScenariosGenerated} role-play scenarios ready offline.`
                : corpusStatus === 'error'
                  ? 'Study German vocabulary, interactive A1–C2 grammar, quizzes, and pronunciation right in your browser.'
                  : 'Loading your German study library...'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <InfoPopover buttonLabel="Article Colors" title="German Article Color Guide">
              <p className="mb-3 text-xs text-[var(--app-text-muted)]">
                Nouns across Flashcards, Grammar, and Dictionary are color-coded by grammatical
                gender:
              </p>
              <div className="space-y-2 text-xs font-semibold">
                <div className="flex items-center justify-between rounded-xl border border-[var(--der-border)] bg-[var(--der-bg)] px-3 py-2 text-[var(--der-text)]">
                  <span>der · Maskulin</span>
                  <span>e.g. der Tisch</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-[var(--die-border)] bg-[var(--die-bg)] px-3 py-2 text-[var(--die-text)]">
                  <span>die · Feminin / Plural</span>
                  <span>e.g. die Zeitung</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-[var(--das-border)] bg-[var(--das-bg)] px-3 py-2 text-[var(--das-text)]">
                  <span>das · Neutral</span>
                  <span>e.g. das Haus</span>
                </div>
              </div>
            </InfoPopover>

            <button
              type="button"
              onClick={handleSampleGreeting}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-3.5 py-2 text-xs font-semibold text-[var(--app-text)] transition-opacity hover:opacity-90 sm:text-sm"
            >
              <Volume2 className="h-4 w-4 text-[var(--app-accent)]" aria-hidden="true" />
              Hear Greeting
            </button>

            <Link
              to="/flashcards"
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--app-accent)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--app-accent-hover)] sm:text-sm"
            >
              Start First Sprint
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {ttsMessage && (
          <p role="status" className="mt-3 text-xs font-medium text-[var(--app-warm)]">
            {ttsMessage}{' '}
            <Link to="/settings" className="underline">
              Check Voice Settings
            </Link>
            .
          </p>
        )}
      </section>

      {/* Real Stats Grid */}
      <section aria-label="Study statistics" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 shadow-xs sm:p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-[var(--app-text-muted)]">
            <span>Daily Streak</span>
            <Flame className="h-4 w-4 text-[var(--app-warm)]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--app-text)]">
            {state.stats.streakDays} {state.stats.streakDays === 1 ? 'day' : 'days'}
          </p>
          <p className="mt-1 text-xs text-[var(--app-text-muted)]">
            {state.stats.lastActiveDate ? `Last active ${state.stats.lastActiveDate}` : 'No sessions yet'}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 shadow-xs sm:p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-[var(--app-text-muted)]">
            <span>Cards Reviewed</span>
            <Layers className="h-4 w-4 text-[var(--app-accent)]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--app-text)]">
            {state.stats.totalReviewed}
          </p>
          <p className="mt-1 text-xs text-[var(--app-text-muted)]">
            Daily goal: {state.settings.dailyGoal} cards
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 shadow-xs sm:p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-[var(--app-text-muted)]">
            <span>Units Done</span>
            <CheckCircle2 className="h-4 w-4 text-[var(--das-text)]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--app-text)]">
            {state.completedLessons.length}
          </p>
          <p className="mt-1 text-xs text-[var(--app-text-muted)]">
            {state.bookmarks.length} bookmarked
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 shadow-xs sm:p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-[var(--app-text-muted)]">
            <span>Quiz Accuracy</span>
            <Target className="h-4 w-4 text-[var(--die-text)]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--app-text)]">
            {quizAccuracy !== null ? `${quizAccuracy}%` : '—'}
          </p>
          <p className="mt-1 text-xs text-[var(--app-text-muted)]">
            {state.stats.quizHistory.length > 0
              ? `${state.stats.quizHistory.length} rounds completed`
              : 'Complete a quiz to track'}
          </p>
        </div>
      </section>

      {/* Onboarding Empty State */}
      {isFreshUser && (
        <section className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-warm-soft)] p-6">
          <h2 className="text-lg font-bold text-[var(--app-text)]">
            Ready to begin? Pick your first activity
          </h2>
          <p className="mt-1 text-sm text-[var(--app-text-muted)]">
            All progress stays locally on your device, with JSON export/restore in Settings. Try
            configuring your German voice first so pronunciation works across every screen.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              to="/settings"
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--app-accent)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--app-accent-hover)]"
            >
              <Volume2 className="h-4 w-4" aria-hidden="true" />
              Configure German Voice
            </Link>
            <Link
              to="/courses"
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-4 py-2 text-sm font-semibold text-[var(--app-text)] hover:bg-[var(--app-surface-alt)]"
            >
              Explore A1–C2 Courses
            </Link>
          </div>
        </section>
      )}

      {/* Study Modules */}
      <section aria-label="Quick study modes">
        <h2 className="mb-3 text-base font-bold text-[var(--app-text)]">Study Modes</h2>
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              to: '/courses',
              icon: Compass,
              title: 'Guided Courses (A1–C2)',
              desc: 'Follow structured CEFR tracks chaining Grammar, Vocab, Role-Play, and Quizzes.',
            },
            {
              to: '/flashcards',
              icon: Layers,
              title: 'Flashcard Sprint',
              desc: 'SM-2 spaced repetition across Nouns, Verbs, Adjectives, Compounds, and Phrases.',
            },
            {
              to: '/grammar',
              icon: BookOpen,
              title: 'Interactive Grammar Lab',
              desc: 'Concise rules, TTS examples, key vocabulary, Quick Checks, and original notes.',
            },
            {
              to: '/quizzes',
              icon: HelpCircle,
              title: 'Article Blitz & Quizzes',
              desc: 'Test der/die/das instincts, cloze sentences, and C1–C2 grammar drills.',
            },
            {
              to: '/dictionary',
              icon: Search,
              title: 'Internal Dictionary',
              desc: 'Search 2,924 entries & phrases with CEFR filters, audio, and lookup popovers.',
            },
            {
              to: '/practice',
              icon: MessageSquare,
              title: 'Tutor Bot & Speaking',
              desc: '49 domain role-plays across Daily Life, Tech, Finance, Sports & Academic.',
            },
          ].map((mod) => {
            const Icon = mod.icon;
            return (
              <Link
                key={mod.to}
                to={mod.to}
                className="group rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 shadow-xs transition-all hover:border-[var(--app-accent)] hover:shadow-md"
              >
                <Icon className="h-6 w-6 text-[var(--app-accent)]" aria-hidden="true" />
                <h3 className="mt-3 font-semibold text-[var(--app-text)] group-hover:text-[var(--app-accent-text)]">
                  {mod.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--app-text-muted)]">
                  {mod.desc}
                </p>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
