# German Learning App

A free, static, client-side German learning web application built from the local Markdown archive (`notes2-markdown-2026-12-29/`) plus curated A1–C2 vocabulary, grammar, course, and role-play datasets, designed for GitHub Pages deployment with zero backend servers or API keys.

## Features
- **Dashboard (`/`):** Daily streak, cards reviewed, units completed, quiz accuracy, article color legend popover, and quick-launch study modes.
- **Flashcards (`/flashcards`):** SM-2 spaced repetition across `All`, `Due Now`, `Nouns`, `Verbs`, `Adjectives`, `Compound Words`, `Phrases & Idioms`, `Topics`, and `A1`–`C2` CEFR filters (inside a collapsible filter drawer), keyboard flip (`Space`) & rating shortcuts (`1`–`4`), `der`/`die`/`das` badges, and German TTS.
- **Grammar Lab (`/grammar`):** 24 interactive `A1`–`C2` grammar units with rule explanations, formula tables, clickable TTS examples, Key Vocabulary links to `/dictionary?q=...`, Quick Checks, a hideable Units sidebar (`Hide Units`), and a collapsed-by-default *"Extra Examples & Notes"* accordion (with zero raw Markdown/assets exposed in `public/`).
- **Guided Courses (`/courses`):** 6 structured CEFR tracks (`A1`–`C2`, 24 modules) with an inline **4-Step Course Player** (`Learn → Vocab Sprint → Role-Play → Checkpoint Quiz`), progress bars, and optional deep links.
- **Quizzes & Cloze (`/quizzes`):** Article Blitz (`der`/`die`/`das`), Fill-in-the-Blank cloze & grammar drills, Multiple Choice, CEFR filters (`A1`–`C2`), `5`/`10`/`20` rounds, and *Retry missed items*.
- **Dictionary (`/dictionary`):** Ranked client-side search across 3,094 entries including 158 `note6` thematic sets (`topics.json`), **"Browse by Topic"** filter (`House`, `Food`, `Shopping`, `Sports`, `Professions`, `Science`, `Numbers`, etc.), collapsible type/gender/CEFR filters, 24-card pagination, local TTS, and safe external lookup links tucked into a per-card Lookup popover.
- **Speaking & Guided Tutor Bot (`/practice`):** 49 zero-key `A1`–`C2` dialogues across 5 domain tracks (`Daily Life & Travel`, `Tech & Engineering`, `Finance & Business`, `Sports & Fitness`, `Academic & Debate`), hideable Scenario list, English translations hidden by default per message, clickable `keyPhrases` badges, collapsible *"Session Vocab Learned"* summary, and browser `SpeechRecognition` (`de-DE`) speaking practice with text-input fallback.
- **Settings (`/settings`):** 4 eye-friendly themes (**Paper & Book**, **Forest & Warm White**, **Slate & Ink**, **Terracotta Library**), dynamic `de-*` Web Speech API voice selector + rate/pitch controls, and `localStorage` (`de_app_v1`) JSON Export, validated Import, and Reset.

## Local Development

### Prerequisites
- Node.js `>= 20` (verified with `v22.23.1`)
- npm `>= 10` (verified with `10.9.8`)

### Commands
- Install dependencies:
  ```bash
  npm install
  ```
- Generate cleaned JSON datasets and substantive `.webp` assets (`public/data/`, `public/assets/`):
  ```bash
  npm run build:data
  ```
- Start local dev server:
  ```bash
  npm run dev
  ```
- Type-check, lint, test, build, and preview:
  ```bash
  npx tsc --noEmit
  npm run lint
  npm test
  npm run build
  npm run preview
  ```

## GitHub Pages Deployment
1. Keep `notes2-markdown-2026-12-29/` committed in the repository (`public/data/` and `public/assets/` are generated automatically during CI via `npm run build:data`).
2. Push to the `main` branch on GitHub:
   ```bash
   git add .
   git commit -m "Update German Learning App"
   git branch -M main
   git remote add origin https://github.com/<your-username>/german-learning-app.git
   git push -u origin main
   ```
3. On GitHub, open **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
4. The workflow in `.github/workflows/deploy.yml` runs `npm ci`, `npm run build:data`, `npm run build` (using `GITHUB_REPOSITORY` for Vite's dynamic `base`), and deploys `dist/` automatically. Routing uses `HashRouter` so all routes resolve cleanly without server rewrites.
