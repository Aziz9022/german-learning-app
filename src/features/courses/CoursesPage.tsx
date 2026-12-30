import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  Compass,
  HelpCircle,
  Layers,
  MessageSquare,
  Play,
  RotateCcw,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAppState } from '../../app/AppStateContext';
import { getCefrBadgeClasses } from '../../lib/cefrStyle';
import { loadCourses } from '../../lib/vocabData';
import type { CefrLevel, CourseModule, CourseTrack } from '../../types/content';
import { CoursePlayer, type CourseStepId } from './CoursePlayer';

function resolveDeckParam(hint: string): string {
  const lower = hint.toLowerCase();
  if (
    lower.includes('phrase') ||
    lower.includes('konnektor') ||
    lower.includes('idiom') ||
    lower.includes('redewendung') ||
    lower.includes('nomen-verb')
  ) {
    return 'phrase';
  }
  if (lower.includes('topic')) return 'topic';
  if (lower.includes('compound')) return 'compound';
  if (lower.includes('verb')) return 'verb';
  if (lower.includes('adj')) return 'adjective';
  if (lower.includes('noun') || lower.includes('people') || lower.includes('place') || lower.includes('thing')) {
    return 'noun';
  }
  return 'all';
}

interface CourseStepMeta {
  key: CourseStepId;
  label: string;
  doneId: string;
  icon: typeof BookOpen;
  isDone: boolean;
}

function getModuleSteps(mod: CourseModule, completedLessons: string[]): CourseStepMeta[] {
  const vocabDoneId = `course-step:${mod.id}:vocab`;
  const practiceDoneId = `course-step:${mod.id}:practice`;
  const quizDoneId = `course-step:${mod.id}:quiz`;

  return [
    {
      key: 'learn',
      label: 'Grammar Unit',
      doneId: mod.grammarUnitId,
      icon: BookOpen,
      isDone: completedLessons.includes(mod.grammarUnitId),
    },
    {
      key: 'vocab',
      label: `Vocab: ${mod.vocabCategoryHint}`,
      doneId: vocabDoneId,
      icon: Layers,
      isDone: completedLessons.includes(vocabDoneId),
    },
    {
      key: 'roleplay',
      label: 'Tutor Role-Play',
      doneId: mod.scenarioId,
      icon: MessageSquare,
      isDone:
        completedLessons.includes(mod.scenarioId) ||
        completedLessons.includes(practiceDoneId),
    },
    {
      key: 'quiz',
      label: 'Quiz Checkpoint',
      doneId: quizDoneId,
      icon: HelpCircle,
      isDone: completedLessons.includes(quizDoneId),
    },
  ];
}

export function CoursesPage() {
  const { state, toggleLessonCompleted } = useAppState();
  const [tracks, setTracks] = useState<CourseTrack[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedCefr, setSelectedCefr] = useState<CefrLevel>('A1');
  const [showTrackSelector, setShowTrackSelector] = useState(true);

  // Active inline Course Player session
  const [activePlayer, setActivePlayer] = useState<{
    module: CourseModule;
    step: CourseStepId;
  } | null>(null);

  const fetchTracks = useCallback(() => {
    setStatus('loading');
    setErrorMsg(null);
    loadCourses()
      .then((data) => {
        setTracks(data);
        setStatus('ready');
      })
      .catch((err: unknown) => {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to load guided courses.');
        setStatus('error');
      });
  }, []);

  useEffect(() => {
    fetchTracks();
  }, [fetchTracks]);

  const activeTrack = useMemo(
    () => tracks.find((t) => t.cefr === selectedCefr) ?? tracks[0] ?? null,
    [tracks, selectedCefr],
  );

  const trackStats = useMemo(() => {
    return tracks.map((track) => {
      let done = 0;
      let total = 0;
      let nextMod = track.modules[0] ?? null;
      let nextStep: CourseStepId = 'learn';
      let foundNext = false;

      for (const mod of track.modules) {
        const steps = getModuleSteps(mod, state.completedLessons);
        total += steps.length;
        for (const s of steps) {
          if (s.isDone) {
            done += 1;
          } else if (!foundNext) {
            nextMod = mod;
            nextStep = s.key;
            foundNext = true;
          }
        }
      }

      const pct = total > 0 ? Math.round((done / total) * 100) : 0;
      return { cefr: track.cefr, done, total, pct, nextMod, nextStep };
    });
  }, [tracks, state.completedLessons]);

  const activeTrackStat = trackStats.find((s) => s.cefr === activeTrack?.cefr);

  const overallProgress = useMemo(() => {
    const done = trackStats.reduce((sum, s) => sum + s.done, 0);
    const total = trackStats.reduce((sum, s) => sum + s.total, 0);
    return {
      done,
      total,
      pct: total > 0 ? Math.round((done / total) * 100) : 0,
    };
  }, [trackStats]);

  const findNextModuleInTracks = (currentMod: CourseModule): CourseModule | null => {
    const allModules = tracks.flatMap((t) => t.modules);
    const idx = allModules.findIndex((m) => m.id === currentMod.id);
    if (idx >= 0 && idx + 1 < allModules.length) {
      return allModules[idx + 1];
    }
    return null;
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--app-text)]">
            Guided Courses (A1–C2)
          </h1>
          <p className="mt-0.5 text-sm text-[var(--app-text-muted)]">
            Complete structured 4-step modules right here: Learn → Vocab → Role-Play → Quiz.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--app-text)]">
            Progress: {overallProgress.done}/{overallProgress.total} ({overallProgress.pct}%)
          </div>
          {!activePlayer && tracks.length > 0 && (
            <button
              type="button"
              onClick={() => setShowTrackSelector((v) => !v)}
              aria-expanded={showTrackSelector}
              className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--app-text)] hover:border-[var(--app-accent)]"
            >
              {showTrackSelector ? 'Hide Tracks' : 'Show Tracks (A1–C2)'}
            </button>
          )}
        </div>
      </header>

      {status === 'loading' && (
        <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-10 text-center text-sm text-[var(--app-text-muted)]">
          Loading A1–C2 guided courses...
        </div>
      )}

      {status === 'error' && (
        <div
          role="alert"
          className="rounded-2xl border border-[var(--die-border)] bg-[var(--die-bg)] p-6 text-center"
        >
          <p className="text-sm font-semibold text-[var(--die-text)]">
            {errorMsg ?? 'Could not load guided courses.'}
          </p>
          <button
            type="button"
            onClick={fetchTracks}
            className="mt-3 inline-flex items-center gap-2 rounded-xl bg-[var(--app-accent)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--app-accent-hover)]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {/* Active Inline 4-Step Course Player */}
      {status === 'ready' && activePlayer && (
        <CoursePlayer
          module={activePlayer.module}
          nextModule={findNextModuleInTracks(activePlayer.module)}
          initialStep={activePlayer.step}
          vocabDeckParam={resolveDeckParam(activePlayer.module.vocabCategoryHint)}
          onBack={() => setActivePlayer(null)}
          onSelectNextModule={(nextMod) => {
            setSelectedCefr(nextMod.cefr);
            setActivePlayer({ module: nextMod, step: 'learn' });
          }}
        />
      )}

      {/* Track & Module Overview */}
      {status === 'ready' && !activePlayer && activeTrack && (
        <>
          {showTrackSelector && (
            <nav
              aria-label="Course CEFR tracks"
              className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6"
            >
              {tracks.map((track) => {
                const stat = trackStats.find((s) => s.cefr === track.cefr);
                const selected = track.cefr === activeTrack.cefr;
                return (
                  <button
                    key={track.cefr}
                    type="button"
                    onClick={() => setSelectedCefr(track.cefr)}
                    aria-pressed={selected}
                    className={[
                      'rounded-2xl border p-3 text-left transition-colors',
                      selected
                        ? 'border-[var(--app-accent)] bg-[var(--app-accent-soft)]'
                        : 'border-[var(--app-border)] bg-[var(--app-surface)] hover:bg-[var(--app-surface-alt)]',
                    ].join(' ')}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${getCefrBadgeClasses(track.cefr)}`}
                      >
                        {track.cefr}
                      </span>
                      <span className="text-xs font-bold text-[var(--app-text)]">
                        {stat?.pct ?? 0}%
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs font-semibold text-[var(--app-text)]">
                      {track.modules.length} Modules
                    </p>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--app-surface-alt)]">
                      <div
                        className="h-full rounded-full bg-[var(--app-accent)] transition-all"
                        style={{ width: `${stat?.pct ?? 0}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </nav>
          )}

          {/* Active Track Banner */}
          <section className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 shadow-xs sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <Compass className="h-4 w-4 text-[var(--app-accent)]" aria-hidden="true" />
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${getCefrBadgeClasses(activeTrack.cefr)}`}
                  >
                    {activeTrack.cefr} Track
                  </span>
                </div>
                <h2 className="mt-1.5 text-xl font-bold text-[var(--app-text)]">
                  {activeTrack.title}
                </h2>
                <p className="mt-1 text-sm text-[var(--app-text-muted)]">
                  {activeTrack.description}
                </p>
              </div>

              {activeTrackStat?.nextMod && (
                <button
                  type="button"
                  onClick={() =>
                    setActivePlayer({
                      module: activeTrackStat.nextMod!,
                      step: activeTrackStat.nextStep,
                    })
                  }
                  className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[var(--app-accent)] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--app-accent-hover)]"
                >
                  Continue Next Step
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </section>

          {/* Track Modules Grid */}
          <section
            aria-label={`${activeTrack.cefr} course modules`}
            className="grid gap-4 md:grid-cols-2"
          >
            {activeTrack.modules.map((mod) => {
              const steps = getModuleSteps(mod, state.completedLessons);
              const doneCount = steps.filter((s) => s.isDone).length;
              const nextStep = steps.find((s) => !s.isDone) ?? steps[0];

              return (
                <article
                  key={mod.id}
                  className="flex flex-col justify-between rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 shadow-xs"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wide text-[var(--app-text-muted)]">
                          Module {mod.order} · {mod.cefr}
                        </span>
                        <h3 className="mt-0.5 text-base font-bold text-[var(--app-text)]">
                          {mod.title}
                        </h3>
                      </div>
                      <span className="shrink-0 rounded-full border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-2.5 py-0.5 text-xs font-bold text-[var(--app-text)]">
                        {doneCount}/{steps.length}
                      </span>
                    </div>

                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--app-text-muted)]">
                      {mod.goal}
                    </p>

                    <div className="mt-4 space-y-2">
                      {steps.map((step) => {
                        const StepIcon = step.icon;
                        return (
                          <div
                            key={step.key}
                            className="flex items-center justify-between gap-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-3 py-2"
                          >
                            <button
                              type="button"
                              onClick={() => toggleLessonCompleted(step.doneId)}
                              aria-pressed={step.isDone}
                              aria-label={`Toggle ${step.label} completion for ${mod.title}`}
                              className="flex min-w-0 flex-1 items-center gap-2 text-left text-xs font-semibold text-[var(--app-text)]"
                            >
                              {step.isDone ? (
                                <CheckCircle2
                                  className="h-4 w-4 shrink-0 text-[var(--das-text)]"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Circle
                                  className="h-4 w-4 shrink-0 text-[var(--app-text-muted)]"
                                  aria-hidden="true"
                                />
                              )}
                              <span
                                className={
                                  step.isDone ? 'line-through opacity-70' : 'truncate'
                                }
                              >
                                {step.label}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setActivePlayer({ module: mod, step: step.key })
                              }
                              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--app-accent-text)] hover:border-[var(--app-accent)]"
                            >
                              <StepIcon className="h-3 w-3" aria-hidden="true" />
                              Start
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mt-4 flex justify-end border-t border-[var(--app-border)] pt-3">
                    <button
                      type="button"
                      onClick={() => setActivePlayer({ module: mod, step: nextStep.key })}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--app-accent)] px-3.5 py-2 text-xs font-bold text-white hover:bg-[var(--app-accent-hover)]"
                    >
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      {doneCount > 0 && doneCount < 4
                        ? `Continue (${nextStep.label})`
                        : 'Open Course Module'}
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        </>
      )}
    </div>
  );
}
