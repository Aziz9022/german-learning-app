# Product Specification — German Learning App (GitHub Pages Edition)

## 1. Problem & Goal
The user has a large, raw, unstructured archive of German class notes (`notes2-markdown-2026-12-29`: 452 `.md` files, 884 `.webp` images, ~12.79 MB across 6 collections). Reading raw Markdown files is slow and passive.
The goal is to transform this raw archive into an **attractive, free, static German learning web app** hosted on **GitHub Pages** for the owner and collaborating friends—combining structured flashcards, full grammar reference/courses, interactive fill-in-the-blank quizzes, an internal dictionary with external links, local TTS with voice selection, browser speech-to-text, and a zero-key preset guided tutor bot.

Success criteria:
- App builds cleanly and runs live on GitHub Pages with zero backend/API errors.
- Clean structured JSON database is generated from the raw notes with dead HTML links stripped and `.webp` assets working.
- Users can study daily, hear German pronunciation via local voices, practice speaking/quizzes, and back up/restore progress via JSON.

## 2. Users, Roles & Permissions
- **Learner (all visitors):** Full access to all lessons, flashcards, quizzes, dictionary, TTS/STT, preset tutor bot, and local progress tracking. No login required.
- **Maintainer/Collaborator (owner & friends on GitHub):** Contributes content updates, pipeline improvements, and code via GitHub pull requests/commits.
- No admin panel, user accounts, or role-based auth backend exists.

## 3. Main User Journeys & Screens
1. **Dashboard (`/`)**
   - Warm welcome, daily streak/goal progress, quick resume card, "Continue Grammar", "Quick Flashcard Sprint", "Article Blitz (`der/die/das`)", and overall stats.
2. **Flashcards (`/flashcards`)**
   - Choose deck (Nouns: People/Places/Things, Verbs, Adjectives, Compound Words, Thematic).
   - Flip card (German + article + color badge -> English + example sentence).
   - Tap speaker icon for local German TTS.
   - Rate recall (`Again`, `Hard`, `Good`, `Easy`) using simple local spaced repetition (SM-2 style).
3. **Grammar & Courses (`/grammar`)**
   - Browse structured lessons derived from `notes1` (Chapters 1–48 + reading texts), `notes3` (Verb/grammar curriculum + appendices), `note4` (Practical 5-book guide), and `note5` (Concise grammar reference).
   - Renders cleaned Markdown, tables, and preserved `.webp` images with chapter progress checkboxes and bookmarks.
4. **Quizzes & Fill-in-the-Blanks (`/quizzes`)**
   - **Article Blitz:** Rapid-fire `der` / `die` / `das` guessing with instant color feedback.
   - **Fill-in-the-Blank:** Interactive sentence completion powered by `notes2` example sentences and `notes3` drills + answer keys.
   - **Multiple Choice / Vocab Match:** German <-> English matching with score summary and retry wrong answers.
5. **Dictionary (`/dictionary`)**
   - Instant client-side search across all parsed vocabulary (`notes2` + `note6` thematic sets + `notes1` glossary).
   - Filter by word type (Noun, Verb, Adjective, Compound) or gender (`der`/`die`/`das`).
   - Shows word, gender badge, English meaning, example sentence, TTS play button, and one-click external lookup links (Wiktionary, DWDS, Linguee, Google Translate).
6. **Speaking & Guided Tutor Bot (`/practice`)**
   - **Preset Teacher Bot:** Zero-key interactive conversation scenarios (greetings, ordering food, travel, emergencies, daily life derived from `note4`) and guided grammar Q&A drills with hint buttons and instant feedback.
   - **Speech-to-Text (STT) Practice:** Speak a displayed German prompt using the microphone (`SpeechRecognition`, `de-DE`); shows live transcript and simple similarity feedback.
7. **Settings (`/settings`)**
   - **Theme:** Light (default, warm & vibrant) / Dark (balanced, not gloomy).
   - **Voice (TTS) Settings:** Dropdown listing all available browser/OS German (`de-DE` / `de-*`) voices, fallback notice if none installed, speech **Rate** (0.5x–1.5x) and **Pitch** sliders, and **Test Voice** button.
   - **Data Management:** Export progress JSON, Import progress JSON (with validation), Reset progress (with confirmation modal).

## 4. Features Split: MVP / LATER / OUT OF SCOPE

### MVP (Phase 1–3)
- `F-01` Build-time Data Ingestion Pipeline (`notes1`–`note6` -> clean JSON + asset paths)
- `F-02` Warm Responsive App Shell, Navigation & Light/Dark Theme
- `F-03` Dashboard with Local Progress, Streak & Quick Actions
- `F-04` Flashcards with Local Spaced Repetition & Filters
- `F-05` Grammar & Course Reader (clean Markdown + `.webp` images + search/bookmarks)
- `F-06` Quizzes & Interactive Fill-in-the-Blanks (`der/die/das`, cloze sentences, MCQ)
- `F-07` Internal Dictionary + External Lookup Links
- `F-08` Local Browser TTS Engine + Voice Selector Settings
- `F-09` Browser Speech-to-Text Practice (with browser-support fallback)
- `F-10` Zero-Key Preset Guided Tutor Bot (scenario dialogues + grammar hints)
- `F-11` Local Progress Persistence + JSON Export/Import Backup

### LATER (Post-MVP)
- Optional OCR pass on `.webp` tables/conjugation charts in `notes1` and `notes3` to convert them into searchable interactive HTML tables.
- Deep PDF spacing/layout repair for `note5` and full visual pairing for `note6`.
- Web-enriched extra fields (CEFR tags, plural forms, verb conjugation tables) verified from public sources.
- PWA installability / offline caching via Service Worker.

### OUT OF SCOPE
- NeuTTS (`neuphonic/neutts`) or any Python/GPU/server-side TTS engine.
- Live LLM chatbot requiring private API keys or backend proxies.
- User accounts, authentication, cloud database sync, or payments.
- Real-time Google Search scraping from client browser (blocked by CORS).

## 5. Acceptance Criteria & Edge Cases (MVP)

- **`F-01` Data Pipeline:**
  - *AC:* Script parses `notes2` into typed JSON (`id`, `word`, `article`, `gender`, `type`, `translation`, `exampleDe`, `exampleEn`, `category`, `source`). Strips dead `.html#filepos...` anchors. Generates lesson index for `notes1`, `notes3`, `note4`, `note5`, `note6` preserving valid `.webp` links.
  - *Edge cases:* Skip/flag malformed entries (e.g., stray non-standard rows like `Airy-fairy` in `ADJECTIVES.md`) into a review log instead of crashing.
- **`F-02` App Shell & Theme:**
  - *AC:* Works cleanly on desktop (1280px+) and mobile (375px+). Default is warm light mode; dark mode toggles immediately and persists.
  - *Edge cases:* WCAG 2.2 AA contrast ratios on both themes.
- **`F-03` Dashboard:**
  - *AC:* Shows cards studied, quiz accuracy, chapters completed, and daily streak calculated from local timestamps.
  - *Edge cases:* Fresh user sees friendly onboarding empty state with "Start First Sprint" button, never blank/zeroed broken charts.
- **`F-04` Flashcards:**
  - *AC:* User can flip card, play TTS, mark `Again/Hard/Good/Easy`, and see next due card order update. State persists across reload.
  - *Edge cases:* Empty deck filter shows clear message and "Reset filters" button.
- **`F-05` Grammar Reader:**
  - *AC:* Navigation sidebar/list lets user open any chapter/topic, render Markdown tables & `.webp` images cleanly, search by title, and toggle "Completed" or "Bookmarked".
  - *Edge cases:* Missing image shows clean fallback box with alt text instead of broken icon.
- **`F-06` Quizzes & Fill-in-the-Blank:**
  - *AC:* User completes a 5/10/20-question round with instant feedback, sees correct answer + short explanation on mistakes, and gets final score + "Retry missed items".
  - *Edge cases:* Prevent double-submit on answer buttons; keep typed input visible after wrong answer before moving on.
- **`F-07` Dictionary:**
  - *AC:* Search updates in <150ms across thousands of entries (paginated or virtualized so DOM stays fast). Gender filters work (`der`/`die`/`das`). External buttons open Wiktionary/DWDS/Linguee/Google Translate in a new tab with safe `rel="noopener noreferrer"`.
  - *Edge cases:* No-match query displays helpful empty state with one-click external lookup links.
- **`F-08` Local TTS & Voice Settings:**
  - *AC:* Uses `window.speechSynthesis`. Settings lists all German (`de*`) voices dynamically (handling async `onvoiceschanged`), lets user pick voice, adjust rate/pitch, and click "Test Voice". Choice persists and applies across all screens.
  - *Edge cases:* If browser has zero German voices installed, shows clear friendly guidance on how to enable OS voices or falls back to default voice without throwing errors.
- **`F-09` Speech-to-Text (STT):**
  - *AC:* Uses `SpeechRecognition` / `webkitSpeechRecognition` with `lang = 'de-DE'`. Displays listening indicator, captured transcript, and simple normalized text match score.
  - *Edge cases:* Unsupported browser (e.g., Firefox) or denied mic permission shows clear friendly state with text-input fallback instead of crashing.
- **`F-10` Preset Teacher Bot:**
  - *AC:* Multi-turn interactive chat UI using curated JSON scenarios (e.g., Cafe, Train Station, Intro, Doctor) and grammar drills. Provides quick-reply chips, free-text check against accepted variations, Hint toggle, and TTS playback for bot messages.
  - *Edge cases:* Unexpected free text gets a helpful hint + suggested valid responses rather than a dead end.
- **`F-11` Local Persistence & Backup:**
  - *AC:* Export downloads a valid versioned JSON file. Import validates schema before applying and confirms before overwriting existing progress. Reset requires confirmation.
  - *Edge cases:* Corrupted/wrong JSON file displays clear validation error and leaves existing progress intact.

## 6. Data Model (Static JSON + Browser Storage)
- `vocab.json`: `{ id, german, article, gender, type, english, exampleDe, exampleEn, category, tags, source }[]`
- `lessons.json` + per-lesson markdown/JSON chunks: `{ id, collection, title, order, summary, tags, contentPath, imageCount }[]`
- `quizzes.json`: `{ id, type, prompt, options?, answer, hint?, explanation?, sourceRef? }[]`
- `botScenarios.json`: `{ id, title, level, steps: { id, botTextDe, botTextEn, hints[], expectedPatterns[], quickReplies[], nextStepId }[] }[]`
- Browser `localStorage` / `IndexedDB` (`de_app_v1`):
  - `settings`: `{ theme, voiceURI, ttsRate, ttsPitch }`
  - `srs`: `{ [vocabId]: { interval, ease, reps, dueAtUtc } }`
  - `completedLessons`: `string[]`
  - `bookmarks`: `string[]`
  - `stats`: `{ streakDays, lastActiveDate, totalReviewed, quizHistory[] }`

## 7. Design Direction
- **Tone:** Warm, encouraging, modern, playful yet clean—inspired by friendly study hubs, NOT gloomy or sterile.
- **Colors (Light default):** Soft warm off-white background (`#FAF9F6` or similar), crisp white cards with soft shadows, rich indigo/teal primary accent, warm amber/coral highlights for streaks & CTA buttons, clear color-coding for German articles (`der` = blue, `die` = rose/red, `das` = emerald/green).
- **Dark Mode:** Deep slate/charcoal (`#111827` / `#1E293B`), never harsh `#000000`.
- **Typography:** Clean sans-serif (e.g., Inter / Plus Jakarta Sans) with strong hierarchy and generous spacing.

## 8. Tech Stack, Hosting & Constraints
- **Frontend:** React + TypeScript + Vite + Tailwind CSS.
- **Hosting:** GitHub Pages (free tier; static files; published site under 1 GB).
- **Asset Size Check:** Archive is ~12.79 MB total—comfortably fits within GitHub Pages limits.
- **Browser Targets:** Modern Chrome, Edge, Safari, Firefox (with graceful STT fallback where unsupported).
- **Security & Privacy:** No user personal data sent to any server. No secrets/API keys. Sanitize any rendered Markdown HTML (e.g., safe React Markdown renderer, no raw `dangerouslySetInnerHTML` with untrusted content). Compatible with standard static web privacy norms.
- **Non-Functional Targets:** Fast initial load (lazy-load large lesson JSONs and paginate dictionary), responsive mobile-first layout, WCAG 2.2 AA accessibility, full keyboard support for flashcards and quizzes.
