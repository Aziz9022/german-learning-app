import {
  Bookmark,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  KeyRound,
  Languages,
  Lightbulb,
  MessageSquare,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAppState } from '../../app/AppStateContext';
import {
  buildTutorSystemPrompt,
  sendAiTutorTurn,
  summarizeAiTutorVocab,
  type AiTutorMessage,
} from '../../lib/aiTutor';
import { CEFR_LEVELS, getCefrBadgeClasses } from '../../lib/cefrStyle';
import {
  isGeminiLiveAudioSupported,
  startGeminiLiveSession,
  type GeminiLiveSessionHandle,
  type LiveConnectionStatus,
} from '../../lib/geminiLive';
import { isTrickyCard } from '../../lib/sm2';
import { loadGeminiApiKey } from '../../lib/storage';
import { createGermanRecognizer, isSttSupported, type GermanRecognizerHandle } from '../../lib/stt';
import { speakGerman, stopSpeaking } from '../../lib/tts';
import { loadVocab } from '../../lib/vocabData';
import type { BotScenario, CefrLevel, KeyPhraseItem, VocabItem } from '../../types/content';

interface AiTutorPanelProps {
  scenarios: BotScenario[];
  initialScenarioId?: string;
  onFallbackToPreset: () => void;
}

export function AiTutorPanel({
  scenarios,
  initialScenarioId,
  onFallbackToPreset,
}: AiTutorPanelProps) {
  const { state } = useAppState();
  const apiKey = loadGeminiApiKey();

  const [mode, setMode] = useState<'turn' | 'live'>('turn');
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(
    initialScenarioId || 'free',
  );
  const [freeLevel, setFreeLevel] = useState<CefrLevel>('B1');
  const [includeUserVocab, setIncludeUserVocab] = useState(true);
  const [userFocusVocab, setUserFocusVocab] = useState<VocabItem[]>([]);

  // Shared conversation log
  const [messages, setMessages] = useState<AiTutorMessage[]>([]);
  const [revealedTranslations, setRevealedTranslations] = useState<Record<string, boolean>>({});
  const [openCoachTips, setOpenCoachTips] = useState<Record<string, boolean>>({});

  // Turn-based chat state
  const [userInput, setUserInput] = useState('');
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [autoSpeakReplies, setAutoSpeakReplies] = useState(true);
  const [autoSendVoice, setAutoSendVoice] = useState(false);
  const [micListening, setMicListening] = useState(false);
  const recognizerRef = useRef<GermanRecognizerHandle | null>(null);

  // Live voice WebSocket state
  const [liveStatus, setLiveStatus] = useState<LiveConnectionStatus>('idle');
  const [liveMuted, setLiveMuted] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [liveDraftUser, setLiveDraftUser] = useState('');
  const [liveDraftTutor, setLiveDraftTutor] = useState('');
  const liveHandleRef = useRef<GeminiLiveSessionHandle | null>(null);

  // Summary vocab extraction state
  const [summarizing, setSummarizing] = useState(false);
  const [summaryResult, setSummaryResult] = useState<{
    summaryEn: string;
    vocab: KeyPhraseItem[];
  } | null>(null);

  const sttSupported = isSttSupported();
  const liveSupported = isGeminiLiveAudioSupported();

  // Load user's Starred & Tricky Words lazily when needed
  useEffect(() => {
    if (!includeUserVocab) return;
    let active = true;
    loadVocab()
      .then((allVocab) => {
        if (!active) return;
        const starred = new Set(state.starredVocabIds);
        const picks = allVocab.filter(
          (v) => starred.has(v.id) || isTrickyCard(state.srs[v.id]),
        );
        setUserFocusVocab(picks.slice(0, 10));
      })
      .catch(() => {
        // Ignore if vocab load unavailable
      });
    return () => {
      active = false;
    };
  }, [includeUserVocab, state.starredVocabIds, state.srs]);

  // Clean up mic / WebSocket on unmount
  useEffect(() => {
    return () => {
      recognizerRef.current?.abort();
      liveHandleRef.current?.stop();
      stopSpeaking();
    };
  }, []);

  const activeScenario = useMemo(
    () =>
      selectedScenarioId === 'free'
        ? null
        : scenarios.find((s) => s.id === selectedScenarioId) ?? null,
    [scenarios, selectedScenarioId],
  );

  const effectiveLevel: CefrLevel = activeScenario?.level ?? freeLevel;

  const systemPrompt = useMemo(
    () =>
      buildTutorSystemPrompt({
        scenario: activeScenario,
        level: freeLevel,
        includeUserVocab,
        userFocusVocab,
        isLiveVoice: mode === 'live',
      }),
    [activeScenario, freeLevel, includeUserVocab, userFocusVocab, mode],
  );

  const resetSession = useCallback(() => {
    liveHandleRef.current?.stop();
    liveHandleRef.current = null;
    setLiveStatus('idle');
    setLiveDraftUser('');
    setLiveDraftTutor('');
    setLiveError(null);
    setMessages([]);
    setRevealedTranslations({});
    setOpenCoachTips({});
    setChatError(null);
    setSummaryResult(null);
  }, []);

  const handleTurnSubmit = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed || sending) return;

      setChatError(null);
      setSummaryResult(null);
      const userMsg: AiTutorMessage = {
        id: `ai-u-${Date.now()}`,
        sender: 'user',
        textDe: trimmed,
      };
      const prevHistory = messages;
      setMessages((prev) => [...prev, userMsg]);
      setUserInput('');
      setSending(true);

      try {
        const res = await sendAiTutorTurn({
          apiKey,
          model: state.settings.geminiChatModel,
          systemPrompt,
          history: prevHistory,
          userText: trimmed,
        });

        const tutorMsg: AiTutorMessage = {
          id: `ai-t-${Date.now() + 1}`,
          sender: 'tutor',
          textDe: res.replyDe,
          textEn: res.replyEn,
          coachTip: res.coachTip,
          newVocab: res.newVocab,
        };
        setMessages((prev) => [...prev, tutorMsg]);
        if (autoSpeakReplies) {
          speakGerman(res.replyDe, state.settings);
        }
      } catch (err) {
        const reason = err instanceof Error ? err.message : 'Unable to reach Gemini Tutor.';
        setChatError(reason);
      } finally {
        setSending(false);
      }
    },
    [
      sending,
      messages,
      apiKey,
      state.settings,
      systemPrompt,
      autoSpeakReplies,
    ],
  );

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    void handleTurnSubmit(userInput);
  };

  const handleToggleMicTurn = () => {
    if (micListening) {
      recognizerRef.current?.stop();
      setMicListening(false);
      return;
    }

    setChatError(null);
    const handle = createGermanRecognizer({
      onTranscript: (text) => {
        setUserInput(text);
        if (autoSendVoice && text.trim()) {
          void handleTurnSubmit(text);
        }
      },
      onError: (msg) => {
        setChatError(msg);
        setMicListening(false);
      },
      onEnd: () => {
        setMicListening(false);
      },
    });

    if (!handle) {
      setChatError('SpeechRecognition is not available in this browser.');
      return;
    }
    recognizerRef.current = handle;
    try {
      handle.start();
      setMicListening(true);
    } catch {
      setChatError('Could not start microphone capture.');
      setMicListening(false);
    }
  };

  const handleStartLiveCall = async () => {
    setLiveError(null);
    setSummaryResult(null);
    setLiveDraftUser('');
    setLiveDraftTutor('');
    setLiveMuted(false);

    try {
      const handle = await startGeminiLiveSession({
        apiKey,
        model: state.settings.geminiLiveModel,
        voiceName: state.settings.geminiVoice,
        systemPrompt,
        onStatusChange: (nextStatus) => {
          setLiveStatus(nextStatus);
        },
        onUserTranscript: (text, isFinal) => {
          if (!isFinal) {
            setLiveDraftUser(text);
          } else {
            setLiveDraftUser('');
            if (text.trim()) {
              setMessages((prev) => [
                ...prev,
                { id: `live-u-${Date.now()}`, sender: 'user', textDe: text },
              ]);
            }
          }
        },
        onTutorTranscript: (text, isFinal) => {
          if (!isFinal) {
            setLiveDraftTutor(text);
          } else {
            setLiveDraftTutor('');
            if (text.trim()) {
              setMessages((prev) => [
                ...prev,
                { id: `live-t-${Date.now() + 1}`, sender: 'tutor', textDe: text },
              ]);
            }
          }
        },
        onError: (errMsg) => {
          setLiveError(`${errMsg} Switched cleanly to Turn-Based Chat fallback.`);
          setMode('turn');
        },
      });
      liveHandleRef.current = handle;
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'Unable to start Live Voice Call.';
      setLiveError(`${reason} Using Turn-Based Chat fallback.`);
      setLiveStatus('error');
      setMode('turn');
    }
  };

  const handleEndLiveCall = () => {
    liveHandleRef.current?.stop();
    liveHandleRef.current = null;
    setLiveStatus('idle');
    setLiveDraftUser('');
    setLiveDraftTutor('');
  };

  const handleToggleMuteLive = () => {
    const next = !liveMuted;
    setLiveMuted(next);
    liveHandleRef.current?.setMuted(next);
  };

  const handleSummarizeVocab = async () => {
    if (messages.length === 0 || summarizing) return;
    setSummarizing(true);
    const res = await summarizeAiTutorVocab({
      apiKey,
      model: state.settings.geminiChatModel,
      messages,
    });
    setSummaryResult(res);
    setSummarizing(false);
  };

  // Fallback notice when no BYOK API key is configured
  if (!apiKey) {
    return (
      <section className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-6 shadow-xs sm:p-8">
        <div className="mx-auto max-w-xl space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--app-accent-soft)] text-[var(--app-accent)]">
            <KeyRound className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="text-xl font-bold text-[var(--app-text)]">
            Live AI German Tutor (Optional BYOK)
          </h2>
          <p className="text-sm leading-relaxed text-[var(--app-text-muted)]">
            Add your own free Google AI Studio Gemini API key in Settings to unlock open-ended
            AI conversation, grammar Coach Tips, and real-time Live Voice Calls. Your key stays
            only in your browser&apos;s <code className="font-mono">localStorage</code>.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to="/settings"
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--app-accent)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--app-accent-hover)]"
            >
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              Add Gemini Key in Settings
            </Link>
            <button
              type="button"
              onClick={onFallbackToPreset}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-4 py-2.5 text-sm font-semibold text-[var(--app-text)] hover:border-[var(--app-accent)]"
            >
              <MessageSquare className="h-4 w-4" aria-hidden="true" />
              Use Zero-Key Preset Bot Instead
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-4">
      {/* Grounding & Mode Controls */}
      <section className="space-y-3 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 shadow-xs">
        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <label
              htmlFor="ai-tutor-scenario-select"
              className="block text-xs font-semibold text-[var(--app-text-muted)]"
            >
              Conversation Context
            </label>
            <select
              id="ai-tutor-scenario-select"
              value={selectedScenarioId}
              onChange={(e) => {
                setSelectedScenarioId(e.target.value);
                resetSession();
              }}
              className="mt-1 w-full rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-3 py-2 text-xs font-semibold text-[var(--app-text)] focus:border-[var(--app-accent)] focus:outline-none"
            >
              <option value="free">Free Conversation (Choose CEFR Level)</option>
              {scenarios.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  [{sc.level}] {sc.domain} — {sc.title}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-2">
            {selectedScenarioId === 'free' ? (
              <div>
                <label
                  htmlFor="ai-tutor-free-level"
                  className="block text-xs font-semibold text-[var(--app-text-muted)]"
                >
                  Target CEFR Level
                </label>
                <select
                  id="ai-tutor-free-level"
                  value={freeLevel}
                  onChange={(e) => setFreeLevel(e.target.value as CefrLevel)}
                  className="mt-1 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-3 py-2 text-xs font-bold text-[var(--app-text)]"
                >
                  {CEFR_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="flex items-center gap-2 py-2">
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${getCefrBadgeClasses(effectiveLevel)}`}
                >
                  {effectiveLevel}
                </span>
                <span className="text-xs font-semibold text-[var(--app-accent-text)]">
                  {activeScenario?.domain}
                </span>
              </div>
            )}

            <div role="group" aria-label="AI Tutor submode" className="flex gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (liveStatus === 'listening' || liveStatus === 'speaking') {
                    handleEndLiveCall();
                  }
                  setMode('turn');
                }}
                aria-pressed={mode === 'turn'}
                className={[
                  'inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold',
                  mode === 'turn'
                    ? 'bg-[var(--app-accent)] text-white'
                    : 'border border-[var(--app-border)] bg-[var(--app-surface-alt)] text-[var(--app-text)]',
                ].join(' ')}
              >
                <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                Chat + Audio
              </button>

              <button
                type="button"
                onClick={() => setMode('live')}
                aria-pressed={mode === 'live'}
                disabled={!liveSupported}
                className={[
                  'inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold disabled:opacity-50',
                  mode === 'live'
                    ? 'bg-[var(--app-accent)] text-white'
                    : 'border border-[var(--app-border)] bg-[var(--app-surface-alt)] text-[var(--app-text)]',
                ].join(' ')}
              >
                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                Live Voice Call
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--app-border)] pt-2.5 text-xs">
          <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-[var(--app-text)]">
            <input
              type="checkbox"
              checked={includeUserVocab}
              onChange={(e) => setIncludeUserVocab(e.target.checked)}
              className="h-3.5 w-3.5 accent-[var(--app-accent)]"
            />
            Include my Tricky / Starred words ({userFocusVocab.length} loaded)
          </label>

          <div className="flex items-center gap-3">
            {mode === 'turn' && (
              <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[var(--app-text-muted)]">
                <input
                  type="checkbox"
                  checked={autoSpeakReplies}
                  onChange={(e) => setAutoSpeakReplies(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[var(--app-accent)]"
                />
                Auto-speak replies
              </label>
            )}
            <button
              type="button"
              onClick={resetSession}
              className="inline-flex items-center gap-1 font-semibold text-[var(--app-accent-text)] hover:underline"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              New Chat
            </button>
          </div>
        </div>
      </section>

      {/* Live Voice Call Controls Banner */}
      {mode === 'live' && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 shadow-xs">
          <div className="flex items-center gap-3">
            <span
              className={[
                'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold',
                liveStatus === 'listening'
                  ? 'border-[var(--das-border)] bg-[var(--das-bg)] text-[var(--das-text)]'
                  : liveStatus === 'speaking'
                    ? 'border-[var(--app-accent)] bg-[var(--app-accent-soft)] text-[var(--app-accent-text)]'
                    : liveStatus === 'error'
                      ? 'border-[var(--die-border)] bg-[var(--die-bg)] text-[var(--die-text)]'
                      : 'border-[var(--app-border)] bg-[var(--app-surface-alt)] text-[var(--app-text)]',
              ].join(' ')}
            >
              {liveStatus === 'connecting' && 'Connecting...'}
              {liveStatus === 'listening' && (liveMuted ? 'Muted' : 'Listening (Live)')}
              {liveStatus === 'speaking' && 'Tutor Speaking'}
              {liveStatus === 'error' && 'Error / Reconnect'}
              {(liveStatus === 'idle' || liveStatus === 'closed') && 'Ready to Call'}
            </span>
            <span className="text-xs text-[var(--app-text-muted)]">
              Model: <code className="font-mono">{state.settings.geminiLiveModel}</code> · Voice:{' '}
              {state.settings.geminiVoice}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {liveStatus === 'idle' || liveStatus === 'closed' || liveStatus === 'error' ? (
              <button
                type="button"
                onClick={() => void handleStartLiveCall()}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--app-accent)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--app-accent-hover)]"
              >
                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                Start Live Voice Call
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleToggleMuteLive}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-3 py-2 text-xs font-semibold text-[var(--app-text)]"
                >
                  {liveMuted ? (
                    <MicOff className="h-3.5 w-3.5 text-[var(--die-text)]" aria-hidden="true" />
                  ) : (
                    <Mic className="h-3.5 w-3.5 text-[var(--das-text)]" aria-hidden="true" />
                  )}
                  {liveMuted ? 'Unmute' : 'Mute'}
                </button>
                <button
                  type="button"
                  onClick={handleEndLiveCall}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--die-border)] bg-[var(--die-bg)] px-3.5 py-2 text-xs font-bold text-[var(--die-text)]"
                >
                  <PhoneOff className="h-3.5 w-3.5" aria-hidden="true" />
                  End Call
                </button>
              </>
            )}
          </div>
        </section>
      )}

      {(liveError || chatError) && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--die-border)] bg-[var(--die-bg)] px-4 py-3 text-xs font-semibold text-[var(--die-text)]"
        >
          {liveError || chatError}
        </div>
      )}

      {/* Conversation Transcript & Turn Input */}
      <section className="space-y-4 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 shadow-xs">
        {messages.length === 0 && !liveDraftUser && !liveDraftTutor ? (
          <div className="py-8 text-center text-sm text-[var(--app-text-muted)]">
            <Sparkles className="mx-auto mb-2 h-6 w-6 text-[var(--app-accent)]" aria-hidden="true" />
            {mode === 'live' ? (
              <p>
                Click <strong>Start Live Voice Call</strong> above to speak naturally in German with
                real-time barge-in and live transcripts.
              </p>
            ) : (
              <p>
                Say hello in German (e.g., <em>&quot;Hallo! Ich möchte heute Deutsch üben.&quot;</em>) to start
                your {effectiveLevel} session.
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-3" aria-live="polite">
            {messages.map((msg) => {
              const showEn = Boolean(revealedTranslations[msg.id]);
              const tipOpen = Boolean(openCoachTips[msg.id]);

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
                        : 'border border-[var(--app-border)] bg-[var(--app-surface-alt)] text-[var(--app-text)]',
                    ].join(' ')}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-medium leading-relaxed">{msg.textDe}</p>
                      {msg.sender === 'tutor' && (
                        <button
                          type="button"
                          aria-label={`Speak tutor reply: ${msg.textDe}`}
                          onClick={() => speakGerman(msg.textDe, state.settings)}
                          className="shrink-0 rounded-lg p-1 text-[var(--app-accent)] hover:bg-[var(--app-surface)]"
                        >
                          <Volume2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    {msg.sender === 'tutor' && msg.textEn && (
                      <div className="mt-2">
                        {showEn && (
                          <p className="mb-1 text-xs text-[var(--app-text-muted)]">{msg.textEn}</p>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedTranslations((p) => ({ ...p, [msg.id]: !p[msg.id] }))
                          }
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--app-accent-text)] hover:underline"
                        >
                          <Languages className="h-3 w-3" aria-hidden="true" />
                          {showEn ? 'Hide Translation' : 'Show Translation'}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Collapsible Coach Tip Badge */}
                  {msg.sender === 'tutor' && msg.coachTip && (
                    <div className="mt-1.5 max-w-[88%]">
                      <button
                        type="button"
                        aria-expanded={tipOpen}
                        onClick={() => setOpenCoachTips((p) => ({ ...p, [msg.id]: !p[msg.id] }))}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--app-border)] bg-[var(--app-warm-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--app-warm)]"
                      >
                        <Lightbulb className="h-3 w-3" aria-hidden="true" />
                        Coach Tip
                        {tipOpen ? (
                          <ChevronDown className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <ChevronRight className="h-3 w-3" aria-hidden="true" />
                        )}
                      </button>
                      {tipOpen && (
                        <p className="mt-1 rounded-xl border border-[var(--app-border)] bg-[var(--app-warm-soft)] px-3 py-2 text-xs text-[var(--app-text)]">
                          {msg.coachTip}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {liveDraftUser && (
              <div className="flex justify-end">
                <div className="max-w-[85%] rounded-2xl bg-[var(--app-accent)]/75 px-4 py-2.5 text-xs italic text-white">
                  {liveDraftUser}...
                </div>
              </div>
            )}

            {liveDraftTutor && (
              <div className="flex justify-start">
                <div className="max-w-[85%] rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-4 py-2.5 text-xs italic text-[var(--app-text)]">
                  {liveDraftTutor}...
                </div>
              </div>
            )}
          </div>
        )}

        {/* Turn-Based Input & Mic Controls */}
        {mode === 'turn' && (
          <div className="space-y-2 border-t border-[var(--app-border)] pt-3">
            {sttSupported && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={handleToggleMicTurn}
                  className={[
                    'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-semibold',
                    micListening
                      ? 'border-[var(--die-border)] bg-[var(--die-bg)] text-[var(--die-text)]'
                      : 'border-[var(--app-border)] bg-[var(--app-surface-alt)] text-[var(--app-text)]',
                  ].join(' ')}
                >
                  <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                  {micListening ? 'Stop Mic' : 'Speak (de-DE)'}
                </button>
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-[var(--app-text-muted)]">
                  <input
                    type="checkbox"
                    checked={autoSendVoice}
                    onChange={(e) => setAutoSendVoice(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[var(--app-accent)]"
                  />
                  Auto-send voice transcript
                </label>
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="flex gap-2">
              <input
                type="text"
                aria-label="Message AI German Tutor"
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                placeholder="Write your German reply..."
                className="flex-1 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-3.5 py-2 text-sm text-[var(--app-text)] focus:border-[var(--app-accent)] focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending || !userInput.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--app-accent)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--app-accent-hover)] disabled:opacity-50"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                {sending ? 'Sending...' : 'Send'}
              </button>
            </form>
          </div>
        )}

        {/* Summarize & Save Vocab Footer */}
        {messages.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--app-border)] pt-3">
            <button
              type="button"
              onClick={() => void handleSummarizeVocab()}
              disabled={summarizing}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] px-3.5 py-2 text-xs font-semibold text-[var(--app-accent-text)] hover:border-[var(--app-accent)] disabled:opacity-50"
            >
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
              {summarizing ? 'Summarizing...' : 'Summarize & Save Vocab'}
            </button>
          </div>
        )}

        {summaryResult && (
          <div className="space-y-3 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-alt)] p-4">
            <p className="text-xs font-medium text-[var(--app-text)]">{summaryResult.summaryEn}</p>
            {summaryResult.vocab.length > 0 && (
              <div className="space-y-1.5">
                {summaryResult.vocab.map((kp) => (
                  <div
                    key={kp.phraseDe}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-2 text-xs"
                  >
                    <div>
                      <span className="font-bold text-[var(--app-text)]">{kp.phraseDe}</span>{' '}
                      <span className="text-[var(--app-text-muted)]">— {kp.meaningEn}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label={`Speak extracted phrase ${kp.phraseDe}`}
                        onClick={() => speakGerman(kp.phraseDe, state.settings)}
                        className="rounded-lg border border-[var(--app-border)] p-1 text-[var(--app-accent)]"
                      >
                        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <Link
                        to={`/dictionary?q=${encodeURIComponent(kp.phraseDe)}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--app-border)] px-2 py-1 text-[11px] font-semibold text-[var(--app-accent-text)]"
                      >
                        Lookup
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
