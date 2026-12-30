# Project Status

Last updated: 2026-12-30

## Done
- **Phase 0 — Project Scaffold & Documentation:**
  - Initialized git repository (`main`) and created `.gitignore`.
  - Saved `AGENTS.md` and `docs/SPEC.md` verbatim.
  - Created documentation set: `README.md`, `PROJECT_STATUS.md`, `docs/ARCHITECTURE.md`, `docs/DATA_PIPELINE.md`, `CHANGELOG.md`, and `scripts/README.md`.
  - Configured React + TypeScript + Vite + Tailwind CSS + `lucide-react` + `react-router-dom` (`HashRouter`) + Vitest + ESLint.
  - Configured dynamic GitHub Pages `base` in `vite.config.ts` (`process.env.GITHUB_REPOSITORY` -> `'/<repo>/'`, local fallback `'./'`).
  - Added starter landing view and passing smoke test (`src/App.test.tsx`).
- **Phase 1 — Build-Time Data Pipeline & QA Report:**
  - Implemented `src/types/content.ts`, `scripts/lib/parsers.ts`, `scripts/lib/botScenariosSeed.ts`, and `scripts/build-data.ts` (`npm run build:data`).
  - Parsed `notes2` (2,465 clean entries) + conservative `note6` filename topics (133 entries) into `public/data/vocab.json` (2,598 total), normalizing gender tags (`der`/`die`/`das`) and logging 34 flagged/malformed entries in `public/data/data-qa-report.json`.
  - Indexed 446 lessons across `notes1`, `notes3`, `note4`, `note5`, `note6` into `public/data/lessons.json` + lazy-loaded per-lesson files under `public/data/lessons/`, stripping 5,656 dead `.html` anchors, filtering 4,746 repeated decorative icon refs (18 unique `<600B` icons), and copying 866 substantive `.webp` assets to `public/assets/`.
  - Generated `public/data/quizzes.json` (2,621 items including 243 verified `notes3` Answer Key cloze drills) and `public/data/botScenarios.json` (5 curated `note4` scenarios).
  - Added unit tests in `scripts/lib/parsers.test.ts` (8 passing tests).
- **Phase 2 — App Shell, Theme, TTS Settings, Dashboard & Persistence:**
  - Implemented `src/types/appState.ts`, `src/lib/storage.ts` (`de_app_v1`, schema-validated JSON import/export, UTC streak tracking), `src/lib/tts.ts` (Web Speech API `de-*` voice enumeration, `voiceschanged` subscription, rate/pitch clamping, fallbacks), and `src/lib/assets.ts`.
  - Implemented `src/app/AppStateContext.tsx` and responsive `src/app/AppShell.tsx` (desktop sidebar, mobile header/drawer/bottom bar, warm `#FAF9F6` light mode and balanced `#111827`/`#1E293B` dark mode).
  - Built `DashboardPage.tsx` (real corpus totals, real user stats, onboarding empty state, greeting TTS) and `SettingsPage.tsx` (theme toggle, German voice selector + fallback notice, rate/pitch sliders, Test Voice, JSON Export/Import confirmation modal, Reset confirmation modal).
  - Added Phase 2 unit & component tests (`storage.test.ts`, `tts.test.ts`, `DashboardPage.test.tsx`, `SettingsPage.test.tsx`, updated `App.test.tsx`) and module READMEs.
- **Phase 3 — Flashcards (SM-2) & Internal Dictionary:**
  - Implemented `src/lib/sm2.ts`, `src/lib/vocabData.ts`, `src/lib/dictionarySearch.ts`, and `src/lib/articleStyle.ts`.
  - Extended `AppStateContext.tsx` with `recordFlashcardReview` to persist SM-2 card state, total reviewed count, and daily streak.
  - Built `FlashcardsPage.tsx` (deck/category + `Due Now` filters, keyboard `Space`/`Enter` flip & `1`–`4` shortcuts, `der`/`die`/`das` color badges, TTS audio, and empty-filter reset) and `DictionaryPage.tsx` (ranked client-side search across `vocab.json` + `note6` topics, type/gender filters, 24-per-page pagination, TTS audio, and safe external lookup links).
  - Added Phase 3 tests (`sm2.test.ts`, `dictionarySearch.test.ts`, `FlashcardsPage.test.tsx`, `DictionaryPage.test.tsx`) and module READMEs.
- **Phase 3.5 — C1/C2 Data & Content Upgrade:**
  - Upgraded `src/types/content.ts` with `CefrLevel` (`A1`–`C2`) across `VocabItem`, `LessonSummary`, `QuizItem`, and `DataQaReport`.
  - Implemented deterministic CEFR tagging (`scripts/lib/cefrTagger.ts`) for existing `notes1`–`note6` content.
  - Added curated C1/C2 seed packs under `scripts/data/`: `c1C2VocabSeed.ts` (Nomen-Verb-Verbindungen, Konnektoren, Wissenschaft & Beruf, Redewendungen, Rektion), `c1C2LessonsSeed.ts` (6 C1/C2 grammar reference modules), and `c1C2QuizzesSeed.ts` (advanced grammar drills).
  - Updated `scripts/build-data.ts` to emit CEFR breakdowns in `public/data/data-qa-report.json` and expanded unit tests in `scripts/lib/parsers.test.ts`.
- **Phase 4 — Grammar & Course Reader, Quizzes & Cloze, and CEFR Filters:**
  - Installed `react-markdown` + `remark-gfm`, added `src/lib/cefrStyle.ts`, extended `vocabData.ts` (`loadLessonDetail`, `loadQuizzes`), `dictionarySearch.ts` (CEFR filter), and `AppStateContext.tsx` (`toggleLessonCompleted`, `toggleBookmark`, `recordQuizResult`).
  - Added `A1`–`C2` CEFR filter pills and badges to `FlashcardsPage.tsx` and `DictionaryPage.tsx` (plus `Phrases & Idioms` deck support).
  - Built `GrammarPage.tsx` (`/grammar`) across `advanced`, `notes1`, `notes3`, `note4`, `note5`, and `note6` with collection & CEFR filters, title search, bookmarks, completion toggles, safe Markdown/GFM tables, and `.webp` diagrams with clean fallback boxes.
  - Built `QuizzesPage.tsx` (`/quizzes`) with Article Blitz, Fill-in-the-Blank, Multiple Choice, and Mixed modes, CEFR filters, `5`/`10`/`20` round lengths, double-submit prevention, preserved wrong cloze input, explanations, and *Retry missed items*.
  - Added Phase 4 tests (`GrammarPage.test.tsx`, `QuizzesPage.test.tsx`) and module READMEs.
- **Phase 5 — Speaking Practice (STT) & Tiered Preset Guided Tutor Bot:**
  - Expanded `scripts/lib/botScenariosSeed.ts` to 12 zero-key scenarios spanning `A1`–`C2` (everyday `note4` situations, `B1`–`B2` apartment/workplace/complaint dialogues, and `C1`–`C2` academic debate & negotiation with Konnektoren/Konjunktiv/Passiversatzformen) and regenerated `public/data/botScenarios.json`.
  - Implemented `src/lib/stt.ts` (`SpeechRecognition`, `de-DE`, permission/unsupported error mapping) and `src/lib/practiceHelpers.ts` (umlaut-tolerant bot reply matching & speech similarity scoring).
  - Built `PracticePage.tsx` (`/practice`) with CEFR-filtered Guided Tutor Bot (quick replies, free-text matching, hints, English toggle, TTS on bot messages, friendly nudges on unexpected replies) and STT Speaking Practice (live transcript, similarity score, and text-input fallback).
  - Added Phase 5 tests (`practiceHelpers.test.ts`, `PracticePage.test.tsx`) and module READMEs.
- **Phase 6 — Final QA, Code-Splitting & GitHub Pages Deployment:**
  - Removed unused `src/features/shared/UpcomingPhasePage.tsx`.
  - Implemented `React.lazy` + `Suspense` route-level code-splitting in `src/App.tsx`, eliminating the >500 kB main chunk warning.
  - Added WCAG 2.2 AA polish: skip-to-main-content link in `AppShell.tsx` and `Escape`-key modal dismissal in `SettingsPage.tsx`.
  - Added `.github/workflows/deploy.yml` for automated GitHub Pages deployment (`npm ci` -> `npm run build:data` -> `npm run build` -> Pages deploy).
  - Updated `README.md`, `PROJECT_STATUS.md`, and `CHANGELOG.md`; verified production bundle via `npm run preview`.
- **Phase 7A — Deep A1–C2 Content, Phrase, Grammar Unit, Course & Scenario Expansion:**
  - Extended `src/types/content.ts` with `DomainTrack`, `KeyPhraseItem`, `GrammarUnit`, `CourseModule`, `CourseTrack`, and expanded `DataQaReport`.
  - Added `scripts/data/phrasesA1ToC2Seed.ts` (236 A1–C2 phrases & C2 rhetoric/precision items), `scripts/data/grammarUnitsSeed.ts` (24 interactive Grammar Units with verified `referenceLessonIds`), `scripts/data/coursesSeed.ts` (6 CEFR tracks / 24 modules), and `scripts/data/botScenarios/` (49 multi-turn domain Tutor Scenarios with `keyPhrases`).
  - Updated `scripts/build-data.ts` and `scripts/lib/parsers.test.ts`; regenerated `public/data/` (`2,924` vocab, `265` phrases, `68` C2 vocab, `24` grammarUnits, `24` course modules, `49` botScenarios, `3,249` quizzes).
- **Phase 7B — Rebrand, 4-Theme System & Decluttered Study UI:**
  - Rebranded app title, navigation, pages, backup filenames, and docs from `DeutschHub` to **German Learning App**.
  - Implemented 4 eye-friendly CSS variable themes (`paper` default, `forest`, `slate`, `terracotta`) in `src/index.css`, `src/lib/theme.ts`, `src/lib/articleStyle.ts`, `src/app/AppStateContext.tsx`, and `SettingsPage.tsx` + quick theme switcher in `AppShell.tsx`, with backward-compatible `'light' -> 'paper'` and `'dark' -> 'slate'` migration in `src/lib/storage.ts`.
  - Added `CollapsibleFilters` and `InfoPopover` in `src/components/ui/` to declutter `DashboardPage`, `FlashcardsPage`, `DictionaryPage`, and `QuizzesPage`, plus URL query param pre-filtering (`?deck=`, `?cefr=`, `?mode=`, `?q=`) and updated unit/component tests.

- **Phase 7C — Interactive Grammar Lab, Guided Courses & Domain Tutor Bot:**
  - Removed superseded `scripts/lib/botScenariosSeed.ts` and cleaned `tsconfig.node.json`; added `loadGrammarUnits()` and `loadCourses()` in `src/lib/vocabData.ts`.
  - Overhauled `GrammarPage.tsx` (`/grammar`) into an Interactive Grammar Lab loading `grammarUnits.json` by CEFR tabs (`A1`–`C2`) with rule summaries, formula tables, clickable TTS examples, Key Vocabulary `/dictionary?q=` pills, Quick Checks, and a collapsed-by-default *"View Reference Notes / Original Diagrams"* accordion rendering `notes1`–`note6`/`advanced` Markdown & `.webp` diagrams.
  - Built `CoursesPage.tsx` (`/courses`, wired lazily in `App.tsx`) across 6 CEFR tracks and 24 modules with progress bars, 4-step completion checklists, and deep links to Grammar, Flashcards, Tutor Bot, and Quizzes.
  - Overhauled `PracticePage.tsx` (`/practice`) with collapsible Domain Track + CEFR filters across 49 scenarios, English translations hidden by default behind per-message toggles (plus optional global override in `InfoPopover`), inline clickable `keyPhrases` badges, automatic scenario completion tracking, and a collapsible *"Session Vocab Learned"* summary.
  - Added `CoursesPage.test.tsx` and updated `GrammarPage.test.tsx`, `PracticePage.test.tsx`, module READMEs, `README.md`, `PROJECT_STATUS.md`, and `CHANGELOG.md`.

- **Phase 8 — Clean JSON-Only Pipeline, Topic Sets, Inline Course Player & Nav Polish:**
  - Upgraded `scripts/build-data.ts` & `scripts/lib/parsers.ts` (`parseNote6Sheet`, `resolveNote6TopicName`) to keep `notes2-markdown-2026-12-29/` strictly build-time: zero raw `.md` files or `.webp` assets are copied into `public/` or `dist/`.
  - Extracted 158 `note6` thematic sets into `public/data/topics.json` (`TopicSet[]`) and 303 clean thematic entries into `vocab.json` (`category: "topic"`), wiring **"Browse by Topic"** into `DictionaryPage.tsx` and a **`Topics`** deck + topic tag pills into `FlashcardsPage.tsx`.
  - Replaced raw Markdown reference loading in `GrammarPage.tsx` with a structured collapsed-by-default *"Extra Examples & Notes"* accordion fed by `grammarUnitNotesSeed.ts`, and added **"Hide Units"** / **"Show Units"** panel toggles (`GrammarPage.tsx`) and **"Hide Scenarios"** / **"Show Scenarios"** toggles (`PracticePage.tsx`).
  - Built `CoursePlayer.tsx` inline inside `CoursesPage.tsx` (`/courses`) with a 4-step stepper (`Learn → Vocab Sprint → Role-Play → Checkpoint Quiz`) and optional full-tool links.
  - Polished mobile navigation & theme drawers in `AppShell.tsx` with backdrop overlays, elevated `z-50` layering, `Escape` dismissal, route-change auto-close, plus collapsible desktop navigation modes (`Sidebar` / `Top Nav` / `Hide` with floating restore controls persisted via `de_app_nav_mode`).

- **Optional Gemini API Prebuilt Voice TTS (BYOK):**
  - Extended `UserSettings` (`voiceEngine`, `geminiModel`, `geminiVoice`) in `src/types/appState.ts` and separated BYOK API key persistence (`de_app_gemini_key_v1`) in `src/lib/storage.ts` so keys are strictly excluded from JSON backup exports.
  - Added `src/lib/geminiTts.ts` (`gemini-3.8-flash-lite-tts` & `gemini-3.8-flash-tts`, dynamic `GET /v1beta/voices` with curated fallback list, memory + `sessionStorage` audio caching, PCM-to-WAV RIFF wrapping) and upgraded `src/lib/tts.ts` + `AppShell.tsx` to play Gemini voices across all screens with non-blocking toast notices and automatic fallback to local `window.speechSynthesis` (`de-DE`) on error, missing key, or HTTP `429`.
  - Updated `SettingsPage.tsx` with the BYOK key/model/voice controls and `PracticePage.tsx` with an active-voice badge linking to `/settings`.

- **Flashcards Active-Recall & Queue Upgrade:**
  - Extended `SrsCardState` (`lapses`, `lastReviewedAtUtc`) and `AppState` (`starredVocabIds`, `flashcardSession`) in `src/types/appState.ts`, `src/lib/storage.ts`, and `src/lib/sm2.ts` (10-minute `Again` delay, 3+ lapse `Tricky Words` detection).
  - Created `src/lib/flashcardHelpers.ts` (`buildFlashcardQueue`, `deterministicShuffle`, `evaluateTypedFlashcardAnswer`, `buildCardHint`) and extended `AppStateContext.tsx` with `undoFlashcardReview`, `toggleStarVocab`, and `reshuffleFlashcards`.
  - Upgraded `FlashcardsPage.tsx` with non-repeating daily resume, `Practice Ahead`, `Starred`, and `Tricky Words` decks, `DE → EN`/`EN → DE`/`Mixed`, `Flip` vs `Type-the-Answer` (with Umlaut/`ß` toolbar), noun `der`/`die`/`das` challenge, live SM-2 interval previews, Undo (`U`/`Ctrl+Z`), sprint goals (`10`/`20`/`50`/`All Due`) + *Review Missed Cards*, Hint, Auto-play audio, keyboard shortcuts, and touch swipe gestures.

- **Live AI German Tutor (BYOK) & Gemini Live Audio:**
  - Extended `UserSettings` (`geminiChatModel`, `geminiLiveModel`) in `src/types/appState.ts`, `src/lib/storage.ts`, and `SettingsPage.tsx`.
  - Built `src/lib/aiTutor.ts` (scenario/CEFR/Tricky-word `buildTutorSystemPrompt`, structured JSON `sendAiTutorTurn`, `summarizeAiTutorVocab`, and `16 kHz`/`24 kHz` PCM resampling & chunking helpers) and `src/lib/geminiLive.ts` (`BidiGenerateContent` WebSocket client with gapless `24 kHz` playback, barge-in interruption, live transcripts, and graceful fallback).
  - Built `src/features/practice/AiTutorPanel.tsx` and added the **Live AI Tutor (BYOK)** tab inside `PracticePage.tsx`, preserving zero-key Preset Bot and STT Reading Practice as defaults.

- **German Stories Reader (`/stories`):**
  - Added sharded story library under `scripts/data/stories/` (`a1.json`–`c2.json`, 14 starter stories across all 8 genres) + `scripts/lib/storySchema.ts`, `scripts/generate-stories.ts` (env `GEMINI_API_KEY` batch scaler toward 105-story quota), and `scripts/build-data.ts` emission into `public/data/stories/{index,a1..c2}.json`.
  - Built `src/lib/storyGloss.ts` (punctuation-preserving interlinear tokenizer + offline `vocab.json`/inflection/function-word glossing), `src/lib/storyData.ts` (lazy shard loader + BYOK custom story generator), `src/lib/storyDb.ts` (IndexedDB `de_stories_db_v1` persistence for uploaded/AI stories and reading progress), and `src/lib/storyImporter.ts` (client-side `.epub` via `fflate`, text-based `.pdf` via `pdfjs-dist` with scanned-PDF warning, and `.txt`).
  - Built `src/features/stories/StoriesPage.tsx`, `StoryReader.tsx`, and `CustomStoryModal.tsx`, wired lazily in `App.tsx` and linked in `AppShell.tsx`, plus unit/component tests (`storyGloss.test.ts`, `storyDb.test.ts`, `StoriesPage.test.tsx`).

## In Progress
- None (Phase 8 complete).

## Blocked
- None.

## Next
- Push Phase 8 commit to `origin/main` and confirm live GitHub Pages deployment.

## Key Decisions Recorded
1. Routing & Base Path: `HashRouter` + dynamic Vite `base` (`GITHUB_REPOSITORY` in CI, `'./'` locally).
2. Data Pipeline Runtime: Node.js + TypeScript (`tsx`) in `scripts/`.
3. Raw Notes Immutability: `notes2-markdown-2026-12-29/` is read-only; generated artifacts live in `public/data/` and `public/assets/` (gitignored).
4. Enrichment Scope: Strictly deterministic offline enrichment from existing notes.
