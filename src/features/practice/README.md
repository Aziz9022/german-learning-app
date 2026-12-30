# Practice Module (`src/features/practice/`)

- `PracticePage.tsx` — Speaking & Guided Tutor Bot workspace (`/practice`) combining:
  - **Zero-Key Preset Guided Tutor Bot:** 49 multi-turn `A1`–`C2` scenarios across 5 domain tracks (`Daily Life & Travel`, `Tech & Engineering`, `Finance & Business`, `Sports & Fitness`, `Academic & Debate`), collapsible track & CEFR filters, per-message *"Show Translation"* toggles (hidden by default) + optional global override in Tutor Options, inline clickable `keyPhrases` badges, TTS playback, and a collapsible *"Session Vocab Learned"* summary upon completion.
  - **Speaking Practice (STT):** Browser `SpeechRecognition` (`de-DE`) with live listening indicator, similarity scoring, and graceful unsupported-browser/mic-denied text-input fallback.
