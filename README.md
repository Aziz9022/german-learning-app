# German Learning App (`DeutschHub`)

A free, static, client-side German learning web application built from the local Markdown archive (`notes2-markdown-2026-12-29/`) plus curated B2–C2 packs, designed for GitHub Pages deployment with zero backend servers or API keys.

## Features
- **Dashboard (`/`):** Daily streak, cards reviewed, completed lessons, quiz accuracy, and quick-launch study modes.
- **Flashcards (`/flashcards`):** SM-2 spaced repetition across `All`, `Due Now`, `Nouns`, `Verbs`, `Adjectives`, `Compound Words`, `Phrases & Idioms`, and `A1`–`C2` CEFR filters, keyboard flip (`Space`) & rating shortcuts (`1`–`4`), `der`/`die`/`das` badges, and German TTS.
- **Grammar & Courses (`/grammar`):** 452 lessons across `notes1`, `notes3`, `note4`, `note5`, `note6`, and `C1–C2 Advanced Grammar` (`advanced`), with CEFR filters, search, bookmarks, completion tracking, safe Markdown/GFM tables, and `.webp` diagrams.
- **Quizzes & Cloze (`/quizzes`):** Article Blitz (`der`/`die`/`das`), Fill-in-the-Blank cloze & grammar drills, Multiple Choice, CEFR filters (`A1`–`C2`), `5`/`10`/`20` rounds, and *Retry missed items*.
- **Dictionary (`/dictionary`):** Ranked client-side search across 2,688 entries + `note6` visual topics, type/gender/CEFR filters, 24-card pagination, local TTS, and safe external lookup links (Wiktionary, DWDS, Linguee, Google Translate).
- **Speaking & Guided Tutor Bot (`/practice`):** 12 zero-key tiered `A1`–`C2` dialogues with hints and TTS, plus browser `SpeechRecognition` (`de-DE`) speaking practice with text-input fallback.
- **Settings (`/settings`):** Warm Light / Balanced Dark theme toggle, dynamic `de-*` Web Speech API voice selector + rate/pitch controls, and `localStorage` (`de_app_v1`) JSON Export, validated Import, and Reset.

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
   git commit -m "Initial release: DeutschHub German Learning App (A1-C2)"
   git branch -M main
   git remote add origin https://github.com/<your-username>/german-learning-app.git
   git push -u origin main
   ```
3. On GitHub, open **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
4. The workflow in `.github/workflows/deploy.yml` runs `npm ci`, `npm run build:data`, `npm run build` (using `GITHUB_REPOSITORY` for Vite's dynamic `base`), and deploys `dist/` automatically. Routing uses `HashRouter` so all routes resolve cleanly without server rewrites.
