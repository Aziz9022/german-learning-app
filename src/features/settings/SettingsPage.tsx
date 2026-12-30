import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  HelpCircle,
  KeyRound,
  Palette,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Square,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useAppState } from '../../app/AppStateContext';
import { GEMINI_CHAT_MODELS, GEMINI_LIVE_MODELS } from '../../lib/aiTutor';
import {
  clearGeminiAudioCache,
  FALLBACK_GEMINI_VOICES,
  fetchGeminiVoices,
  GEMINI_TTS_MODELS,
  type GeminiVoiceOption,
} from '../../lib/geminiTts';
import {
  clearGeminiApiKey,
  loadGeminiApiKey,
  saveGeminiApiKey,
  serializeBackup,
  validateBackupPayload,
} from '../../lib/storage';
import { THEME_OPTIONS } from '../../lib/theme';
import {
  getGermanVoices,
  isTtsSupported,
  speakGerman,
  stopSpeaking,
  subscribeToVoices,
} from '../../lib/tts';
import type { AppState, GeminiChatModel, GeminiLiveModel, GeminiTtsModel } from '../../types/appState';

export function SettingsPage() {
  const { state, updateSettings, setTheme, replaceStateFromImport, resetProgress } = useAppState();

  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => getGermanVoices());
  const [testPhrase, setTestPhrase] = useState(
    'Guten Tag! Ich lerne jeden Tag ein bisschen Deutsch.',
  );
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ttsStatus, setTtsStatus] = useState<string | null>(null);

  // Gemini BYOK TTS state (stored separately from de_app_v1 backup)
  const [geminiKeyInput, setGeminiKeyInput] = useState(() => loadGeminiApiKey());
  const [savedGeminiKey, setSavedGeminiKey] = useState(() => loadGeminiApiKey());
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [showKeyGuide, setShowKeyGuide] = useState(false);
  const [geminiKeyMessage, setGeminiKeyMessage] = useState<string | null>(null);
  const [geminiVoices, setGeminiVoices] = useState<GeminiVoiceOption[]>(FALLBACK_GEMINI_VOICES);
  const [loadingGeminiVoices, setLoadingGeminiVoices] = useState(false);
  const [geminiVoicesStatus, setGeminiVoicesStatus] = useState<string | null>(null);

  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const [pendingImport, setPendingImport] = useState<AppState | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const ttsAvailable = isTtsSupported();

  const refreshGeminiVoices = useCallback(async (keyToUse: string) => {
    setLoadingGeminiVoices(true);
    setGeminiVoicesStatus(null);
    const res = await fetchGeminiVoices(keyToUse);
    setGeminiVoices(res.voices);
    if (res.error) {
      setGeminiVoicesStatus(res.error);
    } else if (res.fromApi) {
      setGeminiVoicesStatus(`Loaded ${res.voices.length} prebuilt voices from Gemini API.`);
    }
    setLoadingGeminiVoices(false);
  }, []);

  useEffect(() => {
    const refresh = () => setVoices(getGermanVoices());
    refresh();
    const unsubscribe = subscribeToVoices(refresh);
    if (savedGeminiKey) {
      void refreshGeminiVoices(savedGeminiKey);
    }
    return () => {
      unsubscribe();
      stopSpeaking();
    };
  }, [savedGeminiKey, refreshGeminiVoices]);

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
      onNotice: (msg) => setTtsStatus(msg),
      onError: (msg) => {
        setIsSpeaking(false);
        setTtsStatus(msg);
      },
    });
    if (!started) {
      setIsSpeaking(false);
    }
  };

  const handleSaveGeminiKey = () => {
    const trimmed = geminiKeyInput.trim();
    if (!trimmed) {
      setGeminiKeyMessage('Enter a Gemini API key first or click Clear Key.');
      return;
    }
    saveGeminiApiKey(trimmed);
    setSavedGeminiKey(trimmed);
    setGeminiKeyMessage('API key saved locally in your browser (excluded from JSON backups).');
    void refreshGeminiVoices(trimmed);
  };

  const handleClearGeminiKey = () => {
    clearGeminiApiKey();
    clearGeminiAudioCache();
    setGeminiKeyInput('');
    setSavedGeminiKey('');
    setGeminiVoices(FALLBACK_GEMINI_VOICES);
    setGeminiVoicesStatus(null);
    setGeminiKeyMessage('Gemini API key cleared from this browser.');
    if (state.settings.voiceEngine === 'gemini') {
      updateSettings({ voiceEngine: 'local' });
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
            German Voice &amp; Pronunciation (TTS)
          </h2>
        </div>
        <p className="mt-1 text-sm text-[var(--app-text-muted)]">
          Defaults to your browser&apos;s free local German voice, with optional BYOK Gemini
          Prebuilt Voices.
        </p>

        {/* Voice Engine Toggle */}
        <div className="mt-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--app-text-muted)]">
            Voice Engine
          </p>
          <div role="group" aria-label="Voice engine selection" className="mt-2 grid gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => updateSettings({ voiceEngine: 'local' })}
              aria-pressed={state.settings.voiceEngine === 'local'}
              className={[
                'rounded-xl border p-3.5 text-left transition-colors',
                state.settings.voiceEngine === 'local'
                  ? 'border-[var(--app-accent)] bg-[var(--app-accent-soft)]'
                  : 'border-[var(--app-border)] bg-[var(--app-surface-alt)] hover:opacity-90',
              ].join(' ')}
            >
              <span className="block text-sm font-bold text-[var(--app-text)]">
                Local Browser TTS (Free, Default)
              </span>
              <span className="mt-0.5 block text-xs text-[var(--app-text-muted)]">
                Web Speech API (<code className="font-mono">de-DE</code>) · Offline, zero API key
              </span>
            </button>

            <button
              type="button"
              onClick={() => updateSettings({ voiceEngine: 'gemini' })}
              aria-pressed={state.settings.voiceEngine === 'gemini'}
              className={[
                'rounded-xl border p-3.5 text-left transition-colors',
                state.settings.voiceEngine === 'gemini'
                  ? 'border-[var(--app-accent)] bg-[var(--app-accent-soft)]'
                  : 'border-[var(--app-border)] bg-[var(--app-surface-alt)] hover:opacity-90',
              ].join(' ')}
            >
              <span className="flex items-center gap-1.5 text-sm font-bold text-[var(--app-text)]">
                <Sparkles className="h-3.5 w-3.5 text-[var(--app-accent)]" aria-hidden="true" />
                Gemini Prebuilt Voices (BYOK)
              </span>
              <span className="mt-0.5 block text-xs text-[var(--app-text-muted)]">
                Bring your own Gemini API key · Auto-falls back to local TTS on error/429
              </span>
            </button>
          </div>
        </div>

        {/* Optional Gemini BYOK Configuration */}
        <div className="mt-5 space-y-4 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[var(--app-accent)]" aria-hidden="true" />
              <h3 className="text-sm font-bold text-[var(--app-text)]">
                Optional Gemini Voice API (BYOK)
              </h3>
            </div>
            <span
              className={[
                'rounded-full border px-2.5 py-0.5 text-[11px] font-bold',
                savedGeminiKey
                  ? 'border-[var(--das-border)] bg-[var(--das-bg)] text-[var(--das-text)]'
                  : 'border-[var(--app-border)] bg-[var(--app-surface)] text-[var(--app-text-muted)]',
              ].join(' ')}
            >
              {savedGeminiKey ? 'Key Saved Locally' : 'No Key Set'}
            </span>
          </div>

          <p className="text-xs leading-relaxed text-[var(--app-text-muted)]">
            Your Gemini API key stays strictly in your own browser&apos;s{' '}
            <code className="rounded bg-[var(--app-surface)] px-1 py-0.5">localStorage</code>, is{' '}
            <strong>excluded from exported JSON backups</strong>, and falls back to local{' '}
            <code className="rounded bg-[var(--app-surface)] px-1 py-0.5">de-DE</code> TTS
            automatically if unset or quota-limited.
          </p>

          <div>
            <label
              htmlFor="gemini-api-key-input"
              className="block text-xs font-semibold text-[var(--app-text)]"
            >
              Gemini API Key
            </label>
            <div className="mt-1.5 flex flex-wrap gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <input
                  id="gemini-api-key-input"
                  type={showGeminiKey ? 'text' : 'password'}
                  autoComplete="off"
                  value={geminiKeyInput}
                  onChange={(e) => setGeminiKeyInput(e.target.value)}
                  placeholder="Paste your AIza... Gemini API key"
                  className="w-full rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] py-2 pl-3 pr-10 text-sm text-[var(--app-text)] focus:border-[var(--app-accent)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowGeminiKey((s) => !s)}
                  aria-label={showGeminiKey ? 'Hide Gemini API key' : 'Show Gemini API key'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--app-text-muted)] hover:text-[var(--app-text)]"
                >
                  {showGeminiKey ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={handleSaveGeminiKey}
                className="rounded-xl bg-[var(--app-accent)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--app-accent-hover)]"
              >
                Save Key
              </button>

              <button
                type="button"
                onClick={handleClearGeminiKey}
                disabled={!savedGeminiKey && !geminiKeyInput}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--die-border)] bg-[var(--die-bg)] px-3 py-2 text-xs font-semibold text-[var(--die-text)] disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Clear Key
              </button>
            </div>
            {geminiKeyMessage && (
              <p role="status" className="mt-1.5 text-xs font-medium text-[var(--app-accent-text)]">
                {geminiKeyMessage}
              </p>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="gemini-model-select"
                className="block text-xs font-semibold text-[var(--app-text)]"
              >
                Gemini TTS Model
              </label>
              <select
                id="gemini-model-select"
                value={state.settings.geminiModel}
                onChange={(e) =>
                  updateSettings({ geminiModel: e.target.value as GeminiTtsModel })
                }
                className="mt-1.5 w-full rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-2 text-xs font-medium text-[var(--app-text)] focus:border-[var(--app-accent)] focus:outline-none"
              >
                {GEMINI_TTS_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="gemini-voice-select"
                  className="block text-xs font-semibold text-[var(--app-text)]"
                >
                  Prebuilt Voice ({geminiVoices.length})
                </label>
                {savedGeminiKey && (
                  <button
                    type="button"
                    onClick={() => void refreshGeminiVoices(savedGeminiKey)}
                    disabled={loadingGeminiVoices}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--app-accent-text)] hover:underline disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-3 w-3 ${loadingGeminiVoices ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    Refresh
                  </button>
                )}
              </div>
              <select
                id="gemini-voice-select"
                value={state.settings.geminiVoice}
                onChange={(e) => updateSettings({ geminiVoice: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-2 text-xs font-medium text-[var(--app-text)] focus:border-[var(--app-accent)] focus:outline-none"
              >
                {geminiVoices.map((gv) => (
                  <option key={gv.name} value={gv.name}>
                    {gv.label}
                    {gv.description ? ` — ${gv.description}` : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {geminiVoicesStatus && (
            <p className="text-[11px] text-[var(--app-text-muted)]">{geminiVoicesStatus}</p>
          )}

          {/* AI Tutor Chat & Live Voice Call Model Selectors */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="gemini-chat-model-select"
                className="block text-xs font-semibold text-[var(--app-text)]"
              >
                AI Tutor Chat Model
              </label>
              <select
                id="gemini-chat-model-select"
                value={state.settings.geminiChatModel}
                onChange={(e) =>
                  updateSettings({ geminiChatModel: e.target.value as GeminiChatModel })
                }
                className="mt-1.5 w-full rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-2 text-xs font-medium text-[var(--app-text)] focus:border-[var(--app-accent)] focus:outline-none"
              >
                {GEMINI_CHAT_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="gemini-live-model-select"
                className="block text-xs font-semibold text-[var(--app-text)]"
              >
                Live Voice Call Model (WebSocket)
              </label>
              <select
                id="gemini-live-model-select"
                value={state.settings.geminiLiveModel}
                onChange={(e) =>
                  updateSettings({ geminiLiveModel: e.target.value as GeminiLiveModel })
                }
                className="mt-1.5 w-full rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-2 text-xs font-medium text-[var(--app-text)] focus:border-[var(--app-accent)] focus:outline-none"
              >
                {GEMINI_LIVE_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Collapsed-by-default BYOK Setup Guide */}
          <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)]">
            <button
              type="button"
              aria-expanded={showKeyGuide}
              onClick={() => setShowKeyGuide((g) => !g)}
              className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-semibold text-[var(--app-accent-text)] hover:bg-[var(--app-surface-alt)]"
            >
              <span className="inline-flex items-center gap-1.5">
                <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                How to get a free key
              </span>
              {showKeyGuide ? (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>

            {showKeyGuide && (
              <ol className="list-decimal space-y-2 border-t border-[var(--app-border)] px-8 py-3.5 text-xs leading-relaxed text-[var(--app-text)]">
                <li>
                  Open{' '}
                  <a
                    href="https://aistudio.google.com/apikey"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[var(--app-accent-text)] underline"
                  >
                    Google AI Studio
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>{' '}
                  and sign in with your Google account.
                </li>
                <li>
                  Go to <strong>Dashboard → API Keys</strong> and click{' '}
                  <strong>Create API key</strong> (new keys created in AI Studio are auth keys
                  restricted to the Gemini API automatically; wait ~1 minute if a brand-new key
                  gives an HTTP 401 on the very first test).
                </li>
                <li>
                  Copy the key, paste it into the <strong>Gemini API Key</strong> field above, and
                  click <strong>Save Key</strong>.
                </li>
                <li>
                  Switch <strong>Voice Engine</strong> to{' '}
                  <strong>Gemini Prebuilt Voices (BYOK)</strong>, pick a voice (e.g.,{' '}
                  <code className="rounded bg-[var(--app-surface-alt)] px-1">Puck</code>,{' '}
                  <code className="rounded bg-[var(--app-surface-alt)] px-1">Charon</code>), and
                  click <strong>Test Voice</strong>.
                </li>
                <li className="text-[var(--app-text-muted)]">
                  <em>Note:</em> Your key is stored only in this browser&apos;s{' '}
                  <code className="rounded bg-[var(--app-surface-alt)] px-1">localStorage</code>{' '}
                  and is <strong>never</strong> included in JSON backups or sent to any server
                  except Google&apos;s API. If you skip this or hit a rate limit, the app
                  automatically falls back to your browser&apos;s built-in German voice.
                </li>
              </ol>
            )}
          </div>
        </div>

        {/* Local Web Speech API Fallback Settings */}
        {!ttsAvailable && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-[var(--app-border)] bg-[var(--app-warm-soft)] p-4 text-sm text-[var(--app-text)]"
          >
            Your browser does not expose <code className="font-mono">window.speechSynthesis</code>.
            Local speech fallback is unavailable unless you configure a Gemini BYOK voice above.
          </div>
        )}

        {ttsAvailable && voices.length === 0 && (
          <div
            role="status"
            className="mt-4 rounded-xl border border-[var(--app-border)] bg-[var(--app-warm-soft)] p-4 text-sm text-[var(--app-text)]"
          >
            <p className="font-semibold">No German (de-DE) system voices detected yet.</p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--app-text-muted)]">
              The app falls back cleanly to your browser&apos;s default voice (or Gemini BYOK if
              enabled). For local OS pronunciation, install a German voice pack in Windows / macOS
              Settings or use Chrome / Microsoft Edge.
            </p>
          </div>
        )}

        <div className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="voice-select"
              className="block text-sm font-medium text-[var(--app-text)]"
            >
              Local Fallback German Voice ({voices.length} available)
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
                  disabled={
                    (!ttsAvailable &&
                      !(state.settings.voiceEngine === 'gemini' && savedGeminiKey)) ||
                    !testPhrase.trim()
                  }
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
          Your flashcards, lesson checkmarks, bookmarks, streaks, and non-secret settings are saved
          locally in{' '}
          <code className="rounded bg-[var(--app-surface-alt)] px-1 py-0.5 text-xs">
            de_app_v1
          </code>
          . Export a JSON file regularly to transfer progress safely (BYOK API keys are always
          excluded from exports).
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
