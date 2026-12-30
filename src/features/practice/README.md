# Practice Module (`src/features/practice/`)

- `PracticePage.tsx` — Speaking, Guided Tutor Bot & Live AI Tutor workspace (`/practice`) combining:
  - **Zero-Key Preset Guided Tutor Bot:** 49 multi-turn `A1`–`C2` scenarios across 5 domain tracks (`Daily Life & Travel`, `Tech & Engineering`, `Finance & Business`, `Sports & Fitness`, `Academic & Debate`), collapsible track & CEFR filters, per-message *"Show Translation"* toggles (hidden by default), inline clickable `keyPhrases` badges, TTS playback, and *"Session Vocab Learned"* summary.
  - **Live AI Tutor (BYOK, `AiTutorPanel.tsx`):** Optional browser-key Gemini tutor grounded in scenario `CEFR` / `domain` / `keyPhrases` + user Starred/Tricky words, offering Turn-Based Chat + Audio (with collapsible *Coach Tips*, STT voice input, and *Summarize & Save Vocab*) and Real-Time Live Voice Calls over `BidiGenerateContent` WebSocket (`16 kHz` mic PCM capture, `24 kHz` gapless audio playback, barge-in interruption, and automatic Turn-Based fallback).
  - **Speaking Practice (STT):** Browser `SpeechRecognition` (`de-DE`) with live listening indicator, similarity scoring, and graceful unsupported-browser/mic-denied text-input fallback.
