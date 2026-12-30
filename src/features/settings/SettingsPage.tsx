import {
  AlertTriangle,
  Check,
  Download,
  Moon,
  RotateCcw,
  Square,
  Sun,
  Upload,
  Volume2,
} from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useAppState } from '../../app/AppStateContext';
import { serializeBackup, validateBackupPayload } from '../../lib/storage';
import {
  getGermanVoices,
  isTtsSupported,
  speakGerman,
  stopSpeaking,
  subscribeToVoices,
} from '../../lib/tts';
import type { AppState } from '../../types/appState';

export function SettingsPage() {
  const { state, updateSettings, replaceStateFromImport, resetProgress } = useAppState();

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
    link.download = `deutschhub-backup-${dateSlug}.json`;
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
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Customize your theme, local German TTS voice, and JSON progress backups.
        </p>
      </header>

      {/* Appearance */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs dark:border-slate-700 dark:bg-[#1E293B]">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Appearance</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Warm light mode is active by default; switch anytime to balanced slate dark mode.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => updateSettings({ theme: 'light' })}
            aria-pressed={state.settings.theme === 'light'}
            className={[
              'flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors',
              state.settings.theme === 'light'
                ? 'border-indigo-600 bg-indigo-50 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200'
                : 'border-stone-200 bg-stone-50 text-slate-700 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
            ].join(' ')}
          >
            <Sun className="h-4 w-4 text-amber-600" aria-hidden="true" />
            Warm Light
          </button>

          <button
            type="button"
            onClick={() => updateSettings({ theme: 'dark' })}
            aria-pressed={state.settings.theme === 'dark'}
            className={[
              'flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors',
              state.settings.theme === 'dark'
                ? 'border-indigo-500 bg-indigo-950/60 text-indigo-200'
                : 'border-stone-200 bg-stone-50 text-slate-700 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
            ].join(' ')}
          >
            <Moon className="h-4 w-4 text-indigo-400" aria-hidden="true" />
            Balanced Dark
          </button>
        </div>
      </section>

      {/* Voice (TTS) Settings */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs dark:border-slate-700 dark:bg-[#1E293B]">
        <div className="flex items-center gap-2">
          <Volume2 className="h-5 w-5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            German Voice (Local TTS)
          </h2>
        </div>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Uses your browser&apos;s built-in Web Speech API—zero servers, zero keys, works offline.
        </p>

        {!ttsAvailable && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
          >
            Your browser does not expose <code className="font-mono">window.speechSynthesis</code>.
            Audio playback is disabled, but all study features continue working normally.
          </div>
        )}

        {ttsAvailable && voices.length === 0 && (
          <div
            role="status"
            className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
          >
            <p className="font-semibold">No German (de-DE) system voices detected yet.</p>
            <p className="mt-1 text-xs leading-relaxed">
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
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              German Voice ({voices.length} available)
            </label>
            <select
              id="voice-select"
              value={state.settings.voiceURI}
              onChange={(e) => updateSettings({ voiceURI: e.target.value })}
              disabled={!ttsAvailable}
              className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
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
                <label
                  htmlFor="tts-rate"
                  className="font-medium text-slate-800 dark:text-slate-200"
                >
                  Speech Rate
                </label>
                <span className="font-mono text-xs text-slate-600 dark:text-slate-300">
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
                className="mt-2 w-full accent-indigo-600"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-sm">
                <label
                  htmlFor="tts-pitch"
                  className="font-medium text-slate-800 dark:text-slate-200"
                >
                  Pitch
                </label>
                <span className="font-mono text-xs text-slate-600 dark:text-slate-300">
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
                className="mt-2 w-full accent-indigo-600"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="tts-test-phrase"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Test Phrase
            </label>
            <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
              <input
                id="tts-test-phrase"
                type="text"
                value={testPhrase}
                onChange={(e) => setTestPhrase(e.target.value)}
                className="flex-1 rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleTestVoice}
                  disabled={!ttsAvailable || !testPhrase.trim()}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  Test Voice
                </button>
                {isSpeaking && (
                  <button
                    type="button"
                    onClick={handleStopVoice}
                    aria-label="Stop speaking"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-stone-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <Square className="h-3.5 w-3.5" aria-hidden="true" />
                    Stop
                  </button>
                )}
              </div>
            </div>
            {ttsStatus && (
              <p role="alert" className="mt-2 text-xs text-rose-700 dark:text-rose-300">
                {ttsStatus}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Data Backup & Reset */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs dark:border-slate-700 dark:bg-[#1E293B]">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          Progress &amp; Backup (Local Storage)
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Your flashcards, lesson checkmarks, bookmarks, streaks, and settings are saved locally in{' '}
          <code className="rounded bg-stone-100 px-1 py-0.5 text-xs dark:bg-slate-800">
            de_app_v1
          </code>
          . Export a JSON file regularly to back up or transfer between devices.
        </p>

        {importError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{importError}</span>
          </div>
        )}

        {importSuccess && (
          <div
            role="status"
            className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
          >
            <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{importSuccess}</span>
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-700"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export Progress (JSON)
          </button>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-stone-300 bg-stone-50 px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-stone-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700">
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
            className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-800 transition-colors hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200 dark:hover:bg-rose-950/70"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-[#1E293B]">
            <h3
              id="import-modal-title"
              className="text-lg font-bold text-slate-900 dark:text-white"
            >
              Confirm Backup Restore
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Restoring this file will overwrite your current local progress with:
            </p>
            <ul className="mt-3 space-y-1 rounded-xl bg-stone-50 p-3 text-sm text-slate-800 dark:bg-slate-800 dark:text-slate-200">
              <li>Streak: {pendingImport.stats.streakDays} days</li>
              <li>Reviewed cards: {pendingImport.stats.totalReviewed}</li>
              <li>SRS cards tracked: {Object.keys(pendingImport.srs).length}</li>
              <li>Completed lessons: {pendingImport.completedLessons.length}</li>
            </ul>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingImport(null)}
                className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-stone-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmImport}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-[#1E293B]">
            <h3
              id="reset-modal-title"
              className="text-lg font-bold text-slate-900 dark:text-white"
            >
              Reset All Study Progress?
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              This will permanently clear your spaced-repetition cards, completed lessons,
              bookmarks, streak, and quiz history (your theme and voice preferences are kept).
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-stone-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700"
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
