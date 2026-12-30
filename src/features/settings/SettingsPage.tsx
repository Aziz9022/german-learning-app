import {
  AlertTriangle,
  Check,
  Download,
  Palette,
  RotateCcw,
  Square,
  Upload,
  Volume2,
} from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useAppState } from '../../app/AppStateContext';
import { serializeBackup, validateBackupPayload } from '../../lib/storage';
import { THEME_OPTIONS } from '../../lib/theme';
import {
  getGermanVoices,
  isTtsSupported,
  speakGerman,
  stopSpeaking,
  subscribeToVoices,
} from '../../lib/tts';
import type { AppState } from '../../types/appState';

export function SettingsPage() {
  const { state, updateSettings, setTheme, replaceStateFromImport, resetProgress } = useAppState();

  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => getGermanVoices());
  const [testPhrase, setTestPhrase] = useState(
    'Guten Tag! Ich lerne jeden Tag ein bisschen Deutsch.',
  );
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ttsStatus, setTtsStatus] = useState<string | null>(null);

  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const [pendingImport, setPendingImport] = useState<AppState | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const ttsAvailable = isTtsSupported();

  useEffect(() => {
    const refresh = () => setVoices(getGermanVoices());
    refresh();
    const unsubscribe = subscribeToVoices(refresh);
    return () => {
      unsubscribe();
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    if (!pendingImport && !confirmResetOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPendingImport(null);
        setConfirmResetOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingImport, confirmResetOpen]);

  const handleTestVoice = () => {
    setTtsStatus(null);
    const started = speakGerman(testPhrase, state.settings, {
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: (msg) => {
        setIsSpeaking(false);
        setTtsStatus(msg);
      },
    });
    if (!started) {
      setIsSpeaking(false);
    }
  };

  const handleStopVoice = () => {
    stopSpeaking();
    setIsSpeaking(false);
  };

  const handleExport = () => {
    const json = serializeBackup(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const dateSlug = new Date().toISOString().slice(0, 10);
    const link = document.createElement('a');
    link.href = url;
    link.download = `german-learning-app-backup-${dateSlug}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    setImportSuccess(null);
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const validation = validateBackupPayload(parsed);
      if (!validation.ok) {
        setImportError(validation.error);
        return;
      }
      setPendingImport(validation.data);
    } catch {
      setImportError('Selected file is not valid JSON. Your existing progress was not changed.');
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleConfirmImport = () => {
    if (!pendingImport) return;
    replaceStateFromImport(pendingImport);
    setPendingImport(null);
    setImportSuccess('Backup restored successfully.');
  };

  const handleConfirmReset = () => {
    resetProgress();
    setConfirmResetOpen(false);
    setImportSuccess('Study progress has been reset.');
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--app-text)]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[var(--app-text-muted)]">
          Choose your study palette, local German TTS voice, and JSON backups for German Learning
          App.
        </p>
      </header>

      {/* 4-Theme Selector */}
      <section className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-6 shadow-xs">
        <div className="flex items-center gap-2">
          <Palette className="h-5 w-5 text-[var(--app-accent)]" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-[var(--app-text)]">Color Theme</h2>
        </div>
        <p className="mt-1 text-sm text-[var(--app-text-muted)]">
          Pick an eye-friendly reading palette—each keeps WCAG 2.2 AA contrast across cards and
          badges.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {THEME_OPTIONS.map((t) => {
            const active = state.settings.theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTheme(t.id)}
                aria-pressed={active}
                className={[
                  'flex flex-col justify-between rounded-xl border p-4 text-left transition-all',
                  active
                    ? 'border-[var(--app-accent)] bg-[var(--app-accent-soft)] ring-1 ring-[var(--app-accent)]'
                    : 'border-[var(--app-border)] bg-[var(--app-surface-alt)] hover:opacity-90',
                ].join(' ')}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[var(--app-text)]">{t.label}</span>
                  <span className="flex gap-1.5" aria-hidden="true">
                    {t.swatches.map((hex) => (
                      <span
                        key={hex}
                        className="h-4 w-4 rounded-full border border-black/20"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-[var(--app-text-muted)]">{t.description}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Voice (TTS) Settings */}
      <section className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-6 shadow-xs">
        <div className="flex items-center gap-2">
          <Volume2 className="h-5 w-5 text-[var(--app-accent)]" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-[var(--app-text)]">
            German Voice (Local TTS)
          </h2>
        </div>
        <p className="mt-1 text-sm text-[var(--app-text-muted)]">
          Uses your browser&apos;s built-in Web Speech API—zero servers, zero keys, works offline.
        </p>

        {!ttsAvailable && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-[var(--app-border)] bg-[var(--app-warm-soft)] p-4 text-sm text-[var(--app-text)]"
          >
            Your browser does not expose <code className="font-mono">window.speechSynthesis</code>.
            Audio playback is disabled, but all study features continue working normally.
          </div>
        )}

        {ttsAvailable && voices.length === 0 && (
          <div
            role="status"
            className="mt-4 rounded-xl border border-[var(--app-border)] bg-[var(--app-warm-soft)] p-4 text-sm text-[var(--app-text)]"
          >
            <p className="font-semibold">No German (de-DE) system voices detected yet.</p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--app-text-muted)]">
              The app will fall back to your browser&apos;s default voice without errors. For the
              best pronunciation, install a German voice pack in Windows Settings (Time &amp;
              Language → Speech), macOS System Settings (Accessibility → Spoken Content), or use
              Microsoft Edge / Chrome natural voices.
            </p>
          </div>
        )}

        <div className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="voice-select"
              className="block text-sm font-medium text-[var(--app-text)]"
            >
              German Voice ({voices.length} available)
            </label>
            <select
              id="voice-select"
              value={state.settings.voiceURI}
              onChange={(e) => updateSettings({ voiceURI: e.target.value })}
              disabled={!ttsAvailable}
              className="mt-1.5 w-full rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-2.5 text-sm text-[var(--app-text)] focus:border-[var(--app-accent)] focus:outline-none"
            >
              <option value="">
                {voices.length > 0
                  ? `Auto (${voices[0].name} · ${voices[0].lang})`
                  : 'Browser Default Fallback'}
              </option>
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="tts-rate" className="font-medium text-[var(--app-text)]">
                  Speech Rate
                </label>
                <span className="font-mono text-xs text-[var(--app-text-muted)]">
                  {state.settings.ttsRate.toFixed(2)}x
                </span>
              </div>
              <input
                id="tts-rate"
                type="range"
                min={0.5}
                max={1.5}
                step={0.05}
                value={state.settings.ttsRate}
                onChange={(e) => updateSettings({ ttsRate: Number(e.target.value) })}
                className="mt-2 w-full accent-[var(--app-accent)]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="tts-pitch" className="font-medium text-[var(--app-text)]">
                  Pitch
                </label>
                <span className="font-mono text-xs text-[var(--app-text-muted)]">
                  {state.settings.ttsPitch.toFixed(2)}
                </span>
              </div>
              <input
                id="tts-pitch"
                type="range"
                min={0.5}
                max={2.0}
                step={0.05}
                value={state.settings.ttsPitch}
                onChange={(e) => updateSettings({ ttsPitch: Number(e.target.value) })}
                className="mt-2 w-full accent-[var(--app-accent)]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="tts-test-phrase"
              className="block text-sm font-medium text-[var(--app-text)]"
            >
              Test Phrase
            </label>
            <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
              <input
                id="tts-test-phrase"
                type="text"
                value={testPhrase}
                onChange={(e) => setTestPhrase(e.target.value)}
                className="flex-1 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-2 text-sm text-[var(--app-text)] focus:border-[var(--app-accent)] focus:outline-none"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleTestVoice}
                  disabled={!ttsAvailable || !testPhrase.trim()}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--app-accent)] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[var(--app-accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  Test Voice
                </button>
                {isSpeaking && (
                  <button
                    type="button"
                    onClick={handleStopVoice}
                    aria-label="Stop speaking"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--app-border)] px-3 py-2 text-sm font-semibold text-[var(--app-text)] hover:bg-[var(--app-surface-alt)]"
                  >
                    <Square className="h-3.5 w-3.5" aria-hidden="true" />
                    Stop
                  </button>
                )}
              </div>
            </div>
            {ttsStatus && (
              <p role="alert" className="mt-2 text-xs text-[var(--die-text)]">
                {ttsStatus}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Data Backup & Reset */}
      <section className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-6 shadow-xs">
        <h2 className="text-lg font-semibold text-[var(--app-text)]">
          Progress &amp; Backup (Local Storage)
        </h2>
        <p className="mt-1 text-sm text-[var(--app-text-muted)]">
          Your flashcards, lesson checkmarks, bookmarks, streaks, and settings are saved locally in{' '}
          <code className="rounded bg-[var(--app-surface-alt)] px-1 py-0.5 text-xs">
            de_app_v1
          </code>
          . Export a JSON file regularly to back up or transfer between devices.
        </p>

        {importError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-[var(--die-border)] bg-[var(--die-bg)] p-3.5 text-sm text-[var(--die-text)]"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{importError}</span>
          </div>
        )}

        {importSuccess && (
          <div
            role="status"
            className="mt-4 flex items-start gap-2 rounded-xl border border-[var(--das-border)] bg-[var(--das-bg)] p-3.5 text-sm text-[var(--das-text)]"
          >
            <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{importSuccess}</span>
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--app-accent)] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--app-accent-hover)]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export Progress (JSON)
          </button>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-4 py-2.5 text-sm font-semibold text-[var(--app-text)] transition-opacity hover:opacity-90">
            <Upload className="h-4 w-4" aria-hidden="true" />
            Import Progress (JSON)
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>

          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--die-border)] bg-[var(--die-bg)] px-4 py-2.5 text-sm font-semibold text-[var(--die-text)] transition-opacity hover:opacity-90"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset Progress
          </button>
        </div>
      </section>

      {/* Import Confirmation Modal */}
      {pendingImport && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="import-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-6 shadow-xl">
            <h3
              id="import-modal-title"
              className="text-lg font-bold text-[var(--app-text)]"
            >
              Confirm Backup Restore
            </h3>
            <p className="mt-2 text-sm text-[var(--app-text-muted)]">
              Restoring this file will overwrite your current local progress with:
            </p>
            <ul className="mt-3 space-y-1 rounded-xl bg-[var(--app-surface-alt)] p-3 text-sm text-[var(--app-text)]">
              <li>Streak: {pendingImport.stats.streakDays} days</li>
              <li>Reviewed cards: {pendingImport.stats.totalReviewed}</li>
              <li>SRS cards tracked: {Object.keys(pendingImport.srs).length}</li>
              <li>Completed lessons: {pendingImport.completedLessons.length}</li>
            </ul>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingImport(null)}
                className="rounded-xl border border-[var(--app-border)] px-4 py-2 text-sm font-semibold text-[var(--app-text)] hover:bg-[var(--app-surface-alt)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmImport}
                className="rounded-xl bg-[var(--app-accent)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--app-accent-hover)]"
              >
                Overwrite &amp; Restore
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Confirmation Modal */}
      {confirmResetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-6 shadow-xl">
            <h3
              id="reset-modal-title"
              className="text-lg font-bold text-[var(--app-text)]"
            >
              Reset All Study Progress?
            </h3>
            <p className="mt-2 text-sm text-[var(--app-text-muted)]">
              This will permanently clear your spaced-repetition cards, completed lessons,
              bookmarks, streak, and quiz history (your theme and voice preferences are kept).
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="rounded-xl border border-[var(--app-border)] px-4 py-2 text-sm font-semibold text-[var(--app-text)] hover:bg-[var(--app-surface-alt)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
              >
                Yes, Reset Progress
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
