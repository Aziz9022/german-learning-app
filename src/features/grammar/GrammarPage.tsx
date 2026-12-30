import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  ExternalLink,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAppState } from '../../app/AppStateContext';
import { getArticleBadgeClasses } from '../../lib/articleStyle';
import { CEFR_LEVELS, getCefrBadgeClasses, type CefrFilter } from '../../lib/cefrStyle';
import { speakGerman } from '../../lib/tts';
import { loadGrammarUnits } from '../../lib/vocabData';
import type { CefrLevel, GrammarUnit } from '../../types/content';

export function GrammarPage() {
  const { state, toggleLessonCompleted, toggleBookmark } = useAppState();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialUnitParam = searchParams.get('unit');

  const [units, setUnits] = useState<GrammarUnit[]>([]);
  const [unitsStatus, setUnitsStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [unitsError, setUnitsError] = useState<string | null>(null);

  const [cefrTab, setCefrTab] = useState<CefrFilter>('A1');
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(initialUnitParam);
  const [showUnitsPanel, setShowUnitsPanel] = useState<boolean>(true);

  // Quick Check answers keyed by `${unitId}:${checkId}`
  const [quickAnswers, setQuickAnswers] = useState<Record<string, string>>({});

  // Collapsed-by-default structured Extra Examples & Notes accordion
  const [extraNotesExpanded, setExtraNotesExpanded] = useState<boolean>(false);

  const fetchGrammarData = useCallback(() => {
    setUnitsStatus('loading');
    setUnitsError(null);
    loadGrammarUnits()
      .then((loadedUnits) => {
        setUnits(loadedUnits);
        setUnitsStatus('ready');
        if (initialUnitParam) {
          const target = loadedUnits.find((u) => u.id === initialUnitParam);
          if (target) {
            setCefrTab(target.cefr);
            setSelectedUnitId(target.id);
          }
        }
      })
      .catch((err: unknown) => {
        setUnitsError(err instanceof Error ? err.message : 'Unable to load grammar units.');
        setUnitsStatus('error');
      });
  }, [initialUnitParam]);

  useEffect(() => {
    fetchGrammarData();
  }, [fetchGrammarData]);

  useEffect(() => {
    const unitParam = searchParams.get('unit');
    if (unitParam && units.length > 0) {
      const target = units.find((u) => u.id === unitParam);
      if (target) {
        setCefrTab(target.cefr);
        setSelectedUnitId(target.id);
      }
    }
  }, [searchParams, units]);

  const unitsInTab = useMemo(() => {
    const list = cefrTab === 'all' ? units : units.filter((u) => u.cefr === cefrTab);
    return [...list].sort((a, b) => a.cefr.localeCompare(b.cefr) || a.order - b.order);
  }, [units, cefrTab]);

  const activeUnit = useMemo(() => {
    if (selectedUnitId) {
      const inTab = unitsInTab.find((u) => u.id === selectedUnitId);
      if (inTab) return inTab;
      if (cefrTab === 'all') {
        const anyMatch = units.find((u) => u.id === selectedUnitId);
        if (anyMatch) return anyMatch;
      }
    }
    return unitsInTab[0] ?? units[0] ?? null;
  }, [selectedUnitId, unitsInTab, cefrTab, units]);

  const activeIndex = useMemo(() => {
    if (!activeUnit) return -1;
    return unitsInTab.findIndex((u) => u.id === activeUnit.id);
  }, [unitsInTab, activeUnit]);

  const prevUnit = activeIndex > 0 ? unitsInTab[activeIndex - 1] : null;
  const nextUnit =
    activeIndex >= 0 && activeIndex < unitsInTab.length - 1 ? unitsInTab[activeIndex + 1] : null;

  const handleSelectCefrTab = (level: CefrFilter) => {
    setCefrTab(level);
    const firstInLevel =
      level === 'all' ? units[0] : units.find((u) => u.cefr === (level as CefrLevel));
    if (firstInLevel) {
      setSelectedUnitId(firstInLevel.id);
      setExtraNotesExpanded(false);
    }
  };

  const handleSelectUnit = (unit: GrammarUnit) => {
    setSelectedUnitId(unit.id);
    setExtraNotesExpanded(false);
    setSearchParams({ unit: unit.id }, { replace: true });
  };

  const handleQuickCheckPick = (unitId: string, checkId: string, option: string) => {
    const key = `${unitId}:${checkId}`;
    if (quickAnswers[key] !== undefined) return;
    setQuickAnswers((prev) => ({ ...prev, [key]: option }));
  };

  const handleResetQuickCheck = (unit: GrammarUnit) => {
    setQuickAnswers((prev) => {
      const next = { ...prev };
      for (const qc of unit.quickChecks) {
        delete next[`${unit.id}:${qc.id}`];
      }
      return next;
    });
  };

  const isUnitCompleted = activeUnit ? state.completedLessons.includes(activeUnit.id) : false;
  const isUnitBookmarked = activeUnit ? state.bookmarks.includes(activeUnit.id) : false;

  const quickCheckStats = useMemo(() => {
    if (!activeUnit) return { answered: 0, correct: 0, total: 0 };
    let answered = 0;
    let correct = 0;
    for (const qc of activeUnit.quickChecks) {
      const picked = quickAnswers[`${activeUnit.id}:${qc.id}`];
      if (picked !== undefined) {
        answered += 1;
        if (picked === qc.answer) correct += 1;
      }
    }
    return { answered, correct, total: activeUnit.quickChecks.length };
  }, [activeUnit, quickAnswers]);

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--app-text)]">
            Interactive Grammar Lab
          </h1>
          <p className="mt-0.5 text-sm text-[var(--app-text-muted)]">
            Structured A1–C2 rules, TTS examples, key vocabulary, and Quick Checks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="rounded-full border border-[var(--das-border)] bg-[var(--das-bg)] px-3 py-1 text-[var(--das-text)]">
            Completed: {state.completedLessons.length}
          </span>
          <span className="rounded-full border border-[var(--app-border)] bg-[var(--app-warm-soft)] px-3 py-1 text-[var(--app-warm)]">
            Bookmarked: {state.bookmarks.length}
          </span>
          <button
            type="button"
            onClick={() => setShowUnitsPanel((v) => !v)}
            aria-expanded={showUnitsPanel}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--app-text)] hover:border-[var(--app-accent)]"
          >
            {showUnitsPanel ? (
              <PanelLeftClose className="h-3.5 w-3.5 text-[var(--app-accent)]" aria-hidden="true" />
            ) : (
              <PanelLeftOpen className="h-3.5 w-3.5 text-[var(--app-accent)]" aria-hidden="true" />
            )}
            {showUnitsPanel ? 'Hide Units' : `Show Units (${unitsInTab.length})`}
          </button>
        </div>
      </header>

      {/* CEFR Level Tabs */}
      <nav aria-label="CEFR grammar level tabs" className="flex flex-wrap items-center gap-1.5">
        {CEFR_LEVELS.map((lvl) => {
          const count = units.filter((u) => u.cefr === lvl).length;
          const active = cefrTab === lvl;
          return (
            <button
              key={lvl}
              type="button"
              onClick={() => handleSelectCefrTab(lvl)}
              aria-pressed={active}
              className={[
                'rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors',
                active
                  ? 'border-[var(--app-accent)] bg-[var(--app-accent)] text-white'
                  : 'border-[var(--app-border)] bg-[var(--app-surface)] text-[var(--app-text)] hover:bg-[var(--app-surface-alt)]',
              ].join(' ')}
            >
              {lvl}
              {count > 0 ? ` (${count})` : ''}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => handleSelectCefrTab('all')}
          aria-pressed={cefrTab === 'all'}
          className={[
            'rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors',
            cefrTab === 'all'
              ? 'border-[var(--app-accent)] bg-[var(--app-accent)] text-white'
              : 'border-[var(--app-border)] bg-[var(--app-surface)] text-[var(--app-text)] hover:bg-[var(--app-surface-alt)]',
          ].join(' ')}
        >
          All ({units.length})
        </button>
      </nav>

      {unitsStatus === 'loading' && (
        <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-10 text-center text-sm text-[var(--app-text-muted)]">
          Loading interactive grammar units...
        </div>
      )}

      {unitsStatus === 'error' && (
        <div
          role="alert"
          className="rounded-2xl border border-[var(--die-border)] bg-[var(--die-bg)] p-6 text-center"
        >
          <p className="text-sm font-semibold text-[var(--die-text)]">
            {unitsError ?? 'Could not load grammar units.'}
          </p>
          <button
            type="button"
            onClick={fetchGrammarData}
            className="mt-3 inline-flex items-center gap-2 rounded-xl bg-[var(--app-accent)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--app-accent-hover)]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {unitsStatus === 'ready' && activeUnit && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Collapsible Unit Selector Sidebar */}
          {showUnitsPanel && (
            <aside aria-label="Grammar units" className="space-y-2 lg:col-span-4">
              {unitsInTab.map((unit) => {
                const selected = unit.id === activeUnit.id;
                const done = state.completedLessons.includes(unit.id);
                const bookmarked = state.bookmarks.includes(unit.id);
                return (
                  <button
                    key={unit.id}
                    type="button"
                    onClick={() => handleSelectUnit(unit)}
                    className={[
                      'w-full rounded-2xl border p-3.5 text-left transition-colors',
                      selected
                        ? 'border-[var(--app-accent)] bg-[var(--app-accent-soft)]'
                        : 'border-[var(--app-border)] bg-[var(--app-surface)] hover:bg-[var(--app-surface-alt)]',
                    ].join(' ')}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${getCefrBadgeClasses(unit.cefr)}`}
                          >
                            {unit.cefr}
                          </span>
                          <span className="text-[11px] font-semibold text-[var(--app-text-muted)]">
                            Unit {unit.order}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-[var(--app-text)]">{unit.title}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {bookmarked && (
                          <Bookmark
                            className="h-3.5 w-3.5 fill-current text-[var(--app-warm)]"
                            aria-label="Bookmarked"
                          />
                        )}
                        {done && (
                          <CheckCircle2
                            className="h-4 w-4 text-[var(--das-text)]"
                            aria-label="Completed"
                          />
                        )}
                      </div>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--app-text-muted)]">
                      {unit.summary}
                    </p>
                  </button>
                );
              })}
            </aside>
          )}

          {/* Primary Interactive Unit Workspace */}
          <article className={`space-y-6 ${showUnitsPanel ? 'lg:col-span-8' : 'lg:col-span-12'}`}>
            <section className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 shadow-xs sm:p-6">
              {/* Unit Header */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--app-border)] pb-4">
                <div>
                  <div className="flex items-center gap-2 text-xs">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 font-bold ${getCefrBadgeClasses(activeUnit.cefr)}`}
                    >
                      {activeUnit.cefr}
                    </span>
                    <span className="font-semibold text-[var(--app-text-muted)]">
                      Unit {activeUnit.order}
                    </span>
                  </div>
                  <h2 className="mt-1.5 text-xl font-bold text-[var(--app-text)]">
                    {activeUnit.title}
                  </h2>
                  <p className="mt-1 text-sm text-[var(--app-text-muted)]">
                    {activeUnit.summary}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleBookmark(activeUnit.id)}
                    aria-pressed={isUnitBookmarked}
                    className={[
                      'inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors',
                      isUnitBookmarked
                        ? 'border-[var(--app-warm)] bg-[var(--app-warm-soft)] text-[var(--app-warm)]'
                        : 'border-[var(--app-border)] bg-[var(--app-surface-alt)] text-[var(--app-text)]',
                    ].join(' ')}
                  >
                    <Bookmark
                      className={`h-3.5 w-3.5 ${isUnitBookmarked ? 'fill-current' : ''}`}
                      aria-hidden="true"
                    />
                    {isUnitBookmarked ? 'Bookmarked' : 'Bookmark'}
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleLessonCompleted(activeUnit.id)}
                    aria-pressed={isUnitCompleted}
                    className={[
                      'inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors',
                      isUnitCompleted
                        ? 'border-[var(--das-border)] bg-[var(--das-bg)] text-[var(--das-text)]'
                        : 'border-[var(--app-border)] bg-[var(--app-surface-alt)] text-[var(--app-text)]',
                    ].join(' ')}
                  >
                    {isUnitCompleted ? (
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Circle className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {isUnitCompleted ? 'Completed' : 'Mark Completed'}
                  </button>
                </div>
              </div>

              {/* 1. Core Rule + Formula Table */}
              <div className="mt-5 space-y-4">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--app-text-muted)]">
                    Rule Summary
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--app-text)]">
                    {activeUnit.ruleExplanation}
                  </p>
                </div>

                {activeUnit.formulaRows.length > 0 && (
                  <div className="overflow-x-auto rounded-xl border border-[var(--app-border)]">
                    <table className="min-w-full divide-y divide-[var(--app-border)] text-left text-xs">
                      <thead className="bg-[var(--app-surface-alt)] font-bold text-[var(--app-text)]">
                        <tr>
                          <th className="px-3.5 py-2.5">Pattern</th>
                          <th className="px-3.5 py-2.5">Structure / Forms</th>
                          <th className="px-3.5 py-2.5">Example</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--app-border)]">
                        {activeUnit.formulaRows.map((row) => (
                          <tr key={row.label} className="bg-[var(--app-surface)]">
                            <td className="px-3.5 py-2.5 font-semibold text-[var(--app-accent-text)]">
                              {row.label}
                            </td>
                            <td className="px-3.5 py-2.5 font-medium text-[var(--app-text)]">
                              {row.pattern}
                              {row.note && (
                                <span className="mt-0.5 block text-[11px] font-normal text-[var(--app-text-muted)]">
                                  {row.note}
                                </span>
                              )}
                            </td>
                            <td className="px-3.5 py-2.5 text-[var(--app-text)]">
                              {row.example}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* 2. Clickable TTS Examples */}
              <div className="mt-6 space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--app-text-muted)]">
                  Examples (Tap to Hear Pronunciation)
                </h3>
                <div className="space-y-2">
                  {activeUnit.examples.map((ex) => (
                    <button
                      key={ex.de}
                      type="button"
                      onClick={() => speakGerman(ex.de, state.settings)}
                      className="flex w-full items-start justify-between gap-3 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-4 py-3 text-left transition-colors hover:border-[var(--app-accent)]"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[var(--app-text)]">{ex.de}</p>
                        <p className="mt-0.5 text-xs text-[var(--app-text-muted)]">{ex.en}</p>
                        {ex.highlight && (
                          <span className="mt-1.5 inline-block rounded-md bg-[var(--app-accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--app-accent-text)]">
                            Focus: {ex.highlight}
                          </span>
                        )}
                      </div>
                      <Volume2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--app-accent)]"
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. Extracted Key Vocabulary */}
              {activeUnit.keyVocabulary.length > 0 && (
                <div className="mt-6 space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--app-text-muted)]">
                    Key Vocabulary (Opens Dictionary)
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {activeUnit.keyVocabulary.map((vocab) => {
                      const articleClasses = getArticleBadgeClasses(vocab.article ?? null);
                      return (
                        <Link
                          key={vocab.word}
                          to={`/dictionary?q=${encodeURIComponent(vocab.word)}`}
                          className={[
                            'inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-opacity hover:opacity-85',
                            vocab.article
                              ? articleClasses
                              : 'border-[var(--app-border)] bg-[var(--app-surface-alt)] text-[var(--app-text)]',
                          ].join(' ')}
                        >
                          <span>
                            {vocab.article ? `${vocab.article} ` : ''}
                            {vocab.word}
                          </span>
                          <span className="opacity-75">— {vocab.gloss}</span>
                          <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 4. Interactive Quick Check */}
              {activeUnit.quickChecks.length > 0 && (
                <div className="mt-6 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-[var(--app-accent)]" aria-hidden="true" />
                      <h3 className="text-sm font-bold text-[var(--app-text)]">
                        Quick Check ({quickCheckStats.correct}/{quickCheckStats.total})
                      </h3>
                    </div>
                    {quickCheckStats.answered > 0 && (
                      <button
                        type="button"
                        onClick={() => handleResetQuickCheck(activeUnit)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--app-accent-text)] hover:underline"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        Reset Check
                      </button>
                    )}
                  </div>

                  <div className="mt-3 space-y-4">
                    {activeUnit.quickChecks.map((qc, idx) => {
                      const picked = quickAnswers[`${activeUnit.id}:${qc.id}`];
                      const hasAnswered = picked !== undefined;
                      const isRight = picked === qc.answer;

                      return (
                        <div
                          key={qc.id}
                          className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-3.5"
                        >
                          <p className="text-sm font-semibold text-[var(--app-text)]">
                            {idx + 1}. {qc.prompt}
                          </p>
                          <div className="mt-2.5 flex flex-wrap gap-2">
                            {qc.options.map((opt) => {
                              const isPickedOpt = picked === opt;
                              const isAnswerOpt = opt === qc.answer;
                              let btnClass =
                                'border-[var(--app-border)] bg-[var(--app-surface-alt)] text-[var(--app-text)] hover:border-[var(--app-accent)]';

                              if (hasAnswered) {
                                if (isAnswerOpt) {
                                  btnClass =
                                    'border-[var(--das-border)] bg-[var(--das-bg)] text-[var(--das-text)]';
                                } else if (isPickedOpt) {
                                  btnClass =
                                    'border-[var(--die-border)] bg-[var(--die-bg)] text-[var(--die-text)]';
                                } else {
                                  btnClass =
                                    'border-[var(--app-border)] bg-[var(--app-surface-alt)] text-[var(--app-text-muted)] opacity-60';
                                }
                              }

                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  disabled={hasAnswered}
                                  onClick={() =>
                                    handleQuickCheckPick(activeUnit.id, qc.id, opt)
                                  }
                                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${btnClass}`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>

                          {hasAnswered && (
                            <div className="mt-2.5 flex items-start gap-2 text-xs">
                              {isRight ? (
                                <CheckCircle2
                                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--das-text)]"
                                  aria-hidden="true"
                                />
                              ) : (
                                <XCircle
                                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--die-text)]"
                                  aria-hidden="true"
                                />
                              )}
                              <p className="text-[var(--app-text-muted)]">
                                <span className="font-bold text-[var(--app-text)]">
                                  {isRight ? 'Richtig! ' : `Answer: ${qc.answer}. `}
                                </span>
                                {qc.explanation}
                              </p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Unit Next/Prev Controls */}
              <div className="mt-6 flex items-center justify-between border-t border-[var(--app-border)] pt-4 text-xs font-semibold">
                {prevUnit ? (
                  <button
                    type="button"
                    onClick={() => handleSelectUnit(prevUnit)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-3 py-2 text-[var(--app-text)] hover:border-[var(--app-accent)]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Unit {prevUnit.order}: {prevUnit.title}
                  </button>
                ) : (
                  <span />
                )}

                {nextUnit && (
                  <button
                    type="button"
                    onClick={() => handleSelectUnit(nextUnit)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-3 py-2 text-[var(--app-accent-text)] hover:border-[var(--app-accent)]"
                  >
                    Unit {nextUnit.order}: {nextUnit.title}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </section>

            {/* 5. Collapsed-by-Default Structured Extra Examples & Notes */}
            <section className="overflow-hidden rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] shadow-xs">
              <button
                type="button"
                aria-expanded={extraNotesExpanded}
                onClick={() => setExtraNotesExpanded((v) => !v)}
                className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-[var(--app-surface-alt)]"
              >
                <div className="flex items-center gap-2.5">
                  <BookOpen className="h-4 w-4 text-[var(--app-accent)]" aria-hidden="true" />
                  <div>
                    <span className="text-sm font-bold text-[var(--app-text)]">
                      Extra Examples &amp; Notes
                    </span>
                    <span className="block text-xs text-[var(--app-text-muted)]">
                      Usage pitfalls, register tips, and bonus pattern reminders
                    </span>
                  </div>
                </div>
                {extraNotesExpanded ? (
                  <ChevronDown className="h-4 w-4 shrink-0 text-[var(--app-text-muted)]" />
                ) : (
                  <ChevronRight className="h-4 w-4 shrink-0 text-[var(--app-text-muted)]" />
                )}
              </button>

              {extraNotesExpanded && (
                <div className="space-y-3 border-t border-[var(--app-border)] p-5 text-sm">
                  {(activeUnit.extraNotes ?? []).length > 0 && (
                    <ul className="list-disc space-y-2 pl-5 text-xs leading-relaxed text-[var(--app-text)] sm:text-sm">
                      {activeUnit.extraNotes?.map((note) => (
                        <li key={note}>{note}</li>
                      ))}
                    </ul>
                  )}

                  {activeUnit.formulaRows.some((r) => r.note) && (
                    <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] p-3.5">
                      <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-[var(--app-text-muted)]">
                        Quick Pattern Reminders
                      </p>
                      <ul className="space-y-1 text-xs text-[var(--app-text)]">
                        {activeUnit.formulaRows
                          .filter((r) => r.note)
                          .map((r) => (
                            <li key={r.label}>
                              <strong className="text-[var(--app-accent-text)]">{r.label}:</strong>{' '}
                              {r.note} — <em>{r.example}</em>
                            </li>
                          ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </section>
          </article>
        </div>
      )}
    </div>
  );
}
