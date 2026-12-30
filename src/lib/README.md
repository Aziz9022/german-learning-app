# Shared Libraries (`src/lib/`)

- `storage.ts` — Local persistence (`localStorage` key `de_app_v1`), strict schema validation for JSON backup import (`validateBackupPayload`), JSON serialization (`serializeBackup`), and UTC streak calculation (`updateStreakStats`).
- `tts.ts` — Browser-native Web Speech API (`window.speechSynthesis`) wrapper with `de-*` voice enumeration, async `voiceschanged` subscription, rate/pitch clamping, and graceful fallbacks.
- `assets.ts` — Base-path-safe URL helper (`assetUrl`) anchored to `import.meta.env.BASE_URL`.
- `sm2.ts` — Pure SM-2 spaced repetition scheduler (`reviewCardSm2`, `isCardDue`, `formatIntervalPreview`).
- `vocabData.ts` — Cached client fetchers for `vocab.json`, `lessons.json`, individual lesson JSON files, `quizzes.json`, and `botScenarios.json`.
- `dictionarySearch.ts` — Client-side search ranking, type/article/CEFR filters, `note6` topic matching, and safe external dictionary URL builders.
- `articleStyle.ts` — Shared Tailwind badge color helpers for `der` / `die` / `das`.
- `cefrStyle.ts` — Shared `CEFR_LEVELS` constant and Tailwind badge color helpers for `A1`–`C2`.
- `stt.ts` — Browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`, `de-DE`) wrapper with graceful unsupported/permission-denied handling.
- `practiceHelpers.ts` — German text normalization, umlaut-tolerant bot pattern evaluation (`evaluateBotReply`), and similarity scoring (`calculateSpeechSimilarity`).
