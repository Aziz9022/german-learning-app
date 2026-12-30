import type { GeminiLiveModel } from '../types/appState';
import {
  base64PcmToFloat32,
  chunkPcmBuffer,
  downsampleFloat32ToInt16Pcm,
  int16ToBase64Pcm,
} from './aiTutor';

export type LiveConnectionStatus =
  | 'idle'
  | 'connecting'
  | 'listening'
  | 'speaking'
  | 'error'
  | 'closed';

export interface GeminiLiveSessionOptions {
  apiKey: string;
  model: GeminiLiveModel;
  voiceName: string;
  systemPrompt: string;
  onStatusChange: (status: LiveConnectionStatus) => void;
  onUserTranscript: (text: string, isFinal: boolean) => void;
  onTutorTranscript: (text: string, isFinal: boolean) => void;
  onError: (message: string) => void;
}

export interface GeminiLiveSessionHandle {
  setMuted: (muted: boolean) => void;
  sendTextPrompt: (text: string) => void;
  stop: () => void;
}

export function isGeminiLiveAudioSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const hasWs = typeof WebSocket !== 'undefined';
  const hasMedia = Boolean(navigator?.mediaDevices?.getUserMedia);
  const hasAudioCtx =
    typeof AudioContext !== 'undefined' ||
    Boolean((window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext);
  return hasWs && hasMedia && hasAudioCtx;
}

function getAudioContextCtor(): typeof AudioContext {
  const win = window as unknown as { webkitAudioContext?: typeof AudioContext };
  return window.AudioContext || win.webkitAudioContext!;
}

export async function startGeminiLiveSession(
  opts: GeminiLiveSessionOptions,
): Promise<GeminiLiveSessionHandle> {
  const apiKey = opts.apiKey.trim();
  if (!apiKey) {
    throw new Error('Gemini API key is required for Live Voice Call.');
  }
  if (!isGeminiLiveAudioSupported()) {
    throw new Error('Browser WebSocket or Web Audio microphone capture is unavailable.');
  }

  let closed = false;
  let muted = false;
  let setupComplete = false;
  let userTurnText = '';
  let tutorTurnText = '';

  let ws: WebSocket | null = null;
  let micStream: MediaStream | null = null;
  let captureCtx: AudioContext | null = null;
  let processorNode: ScriptProcessorNode | null = null;
  let playbackCtx: AudioContext | null = null;
  let nextPlayTime = 0;
  const activeSources = new Set<AudioBufferSourceNode>();

  const clearPlaybackQueue = () => {
    for (const src of activeSources) {
      try {
        src.onended = null;
        src.stop();
      } catch {
        // Ignore already-stopped audio nodes
      }
    }
    activeSources.clear();
    nextPlayTime = 0;
  };

  const cleanup = () => {
    if (closed) return;
    closed = true;
    clearPlaybackQueue();

    if (processorNode) {
      try {
        processorNode.disconnect();
        processorNode.onaudioprocess = null;
      } catch {
        // Ignore teardown errors
      }
      processorNode = null;
    }

    if (micStream) {
      for (const track of micStream.getTracks()) {
        track.stop();
      }
      micStream = null;
    }

    if (captureCtx) {
      void captureCtx.close().catch(() => {});
      captureCtx = null;
    }

    if (playbackCtx) {
      void playbackCtx.close().catch(() => {});
      playbackCtx = null;
    }

    if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
      try {
        ws.close(1000, 'Session ended');
      } catch {
        // Ignore close errors
      }
    }
    ws = null;
  };

  const schedulePcmAudio = (base64Data: string, mimeType: string) => {
    if (closed) return;
    try {
      const rateMatch = mimeType.match(/rate=(\d+)/i);
      const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
      const samples = base64PcmToFloat32(base64Data);
      if (samples.length === 0) return;

      if (!playbackCtx) {
        const AudioCtx = getAudioContextCtor();
        playbackCtx = new AudioCtx({ sampleRate: 24000 });
      }
      if (playbackCtx.state === 'suspended') {
        void playbackCtx.resume();
      }

      const buffer = playbackCtx.createBuffer(1, samples.length, sampleRate);
      buffer.copyToChannel(samples as Float32Array<ArrayBuffer>, 0);

      const source = playbackCtx.createBufferSource();
      source.buffer = buffer;
      source.connect(playbackCtx.destination);

      const now = playbackCtx.currentTime;
      const startAt = Math.max(now + 0.02, nextPlayTime);
      nextPlayTime = startAt + buffer.duration;

      activeSources.add(source);
      opts.onStatusChange('speaking');

      source.onended = () => {
        activeSources.delete(source);
        if (!closed && activeSources.size === 0) {
          opts.onStatusChange('listening');
        }
      };
      source.start(startAt);
    } catch {
      // Ignore individual malformed audio chunks cleanly
    }
  };

  const startMicStreaming = async () => {
    micStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
      },
    });
    if (closed) {
      cleanup();
      return;
    }

    const AudioCtx = getAudioContextCtor();
    captureCtx = new AudioCtx();
    if (captureCtx.state === 'suspended') {
      await captureCtx.resume();
    }

    const source = captureCtx.createMediaStreamSource(micStream);
    processorNode = captureCtx.createScriptProcessor(2048, 1, 1);
    const silentGain = captureCtx.createGain();
    silentGain.gain.value = 0;

    processorNode.onaudioprocess = (ev) => {
      if (closed || muted || !setupComplete || !ws || ws.readyState !== WebSocket.OPEN) {
        return;
      }
      const input = ev.inputBuffer.getChannelData(0);
      const pcm = downsampleFloat32ToInt16Pcm(input, captureCtx?.sampleRate ?? 48000, 16000);
      for (const chunk of chunkPcmBuffer(pcm, 2048)) {
        const b64 = int16ToBase64Pcm(chunk);
        ws.send(
          JSON.stringify({
            realtimeInput: {
              mediaChunks: [
                {
                  mimeType: 'audio/pcm;rate=16000',
                  data: b64,
                },
              ],
            },
          }),
        );
      }
    };

    source.connect(processorNode);
    processorNode.connect(silentGain);
    silentGain.connect(captureCtx.destination);
  };

  opts.onStatusChange('connecting');

  const wsUrl = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${encodeURIComponent(apiKey)}`;
  ws = new WebSocket(wsUrl);

  ws.onopen = () => {
    if (!ws || closed) return;
    ws.send(
      JSON.stringify({
        setup: {
          model: `models/${opts.model}`,
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: opts.voiceName || 'Puck',
                },
              },
            },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: {
            parts: [{ text: opts.systemPrompt }],
          },
        },
      }),
    );
  };

  ws.onmessage = async (event) => {
    if (closed) return;
    try {
      const raw =
        typeof event.data === 'string'
          ? event.data
          : event.data instanceof Blob
            ? await event.data.text()
            : '';
      if (!raw) return;

      const msg = JSON.parse(raw) as {
        setupComplete?: unknown;
        error?: { message?: string };
        serverContent?: {
          interrupted?: boolean;
          turnComplete?: boolean;
          inputTranscription?: { text?: string };
          outputTranscription?: { text?: string };
          modelTurn?: {
            parts?: Array<{
              text?: string;
              inlineData?: { data?: string; mimeType?: string };
            }>;
          };
        };
      };

      if (msg.error?.message) {
        opts.onError(msg.error.message);
        opts.onStatusChange('error');
        cleanup();
        return;
      }

      if (msg.setupComplete && !setupComplete) {
        setupComplete = true;
        try {
          await startMicStreaming();
        } catch (micErr) {
          const reason =
            micErr instanceof Error
              ? micErr.message
              : 'Microphone permission denied for Live Voice Call.';
          opts.onError(reason);
          opts.onStatusChange('error');
          cleanup();
          return;
        }
        opts.onStatusChange('listening');
        // Kick off greeting so session starts briskly
        ws?.send(
          JSON.stringify({
            realtimeInput: {
              text: 'Hallo! Bitte begrüße mich kurz auf Deutsch und beginne das Gespräch.',
            },
          }),
        );
        return;
      }

      const sc = msg.serverContent;
      if (!sc) return;

      if (sc.interrupted) {
        clearPlaybackQueue();
        if (tutorTurnText.trim()) {
          opts.onTutorTranscript(tutorTurnText.trim(), true);
          tutorTurnText = '';
        }
        opts.onStatusChange('listening');
      }

      if (sc.inputTranscription?.text) {
        userTurnText += sc.inputTranscription.text;
        opts.onUserTranscript(userTurnText.trim(), false);
      }

      if (sc.outputTranscription?.text) {
        tutorTurnText += sc.outputTranscription.text;
        opts.onTutorTranscript(tutorTurnText.trim(), false);
      }

      for (const part of sc.modelTurn?.parts ?? []) {
        if (part.inlineData?.data) {
          schedulePcmAudio(part.inlineData.data, part.inlineData.mimeType ?? 'audio/pcm;rate=24000');
        }
      }

      if (sc.turnComplete) {
        if (userTurnText.trim()) {
          opts.onUserTranscript(userTurnText.trim(), true);
          userTurnText = '';
        }
        if (tutorTurnText.trim()) {
          opts.onTutorTranscript(tutorTurnText.trim(), true);
          tutorTurnText = '';
        }
        if (activeSources.size === 0) {
          opts.onStatusChange('listening');
        }
      }
    } catch {
      // Ignore unparseable keepalive frames cleanly
    }
  };

  ws.onerror = () => {
    if (closed) return;
    opts.onError('Gemini Live WebSocket connection failed or was blocked.');
    opts.onStatusChange('error');
    cleanup();
  };

  ws.onclose = (ev) => {
    if (closed) return;
    if (ev.code !== 1000) {
      opts.onError(
        ev.code === 1008
          ? 'Live session timed out (120s inactivity) or policy rejected.'
          : `Live connection closed (code ${ev.code}).`,
      );
      opts.onStatusChange('error');
    } else {
      opts.onStatusChange('closed');
    }
    cleanup();
  };

  return {
    setMuted: (nextMuted: boolean) => {
      muted = nextMuted;
      if (nextMuted) {
        clearPlaybackQueue();
      }
    },
    sendTextPrompt: (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || !ws || ws.readyState !== WebSocket.OPEN || !setupComplete) return;
      ws.send(
        JSON.stringify({
          realtimeInput: { text: trimmed },
        }),
      );
    },
    stop: () => {
      opts.onStatusChange('closed');
      cleanup();
    },
  };
}
