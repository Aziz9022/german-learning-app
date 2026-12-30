# Architecture Overview

## High-Level Design
This application is a 100% static, client-side Single Page Application (SPA) deployed to GitHub Pages. All note parsing and enrichment happen at build time via Node.js/TypeScript scripts, outputting static JSON datasets and `.webp` media into `public/` for lazy fetching in the browser.

## Repository Structure (Target)
```text
.
├── AGENTS.md                        # Project & coding rules
├── docs/
│   ├── SPEC.md                      # Product specification & acceptance criteria
│   ├── ARCHITECTURE.md              # System architecture (this file)
│   └── DATA_PIPELINE.md             # Data cleaning & enrichment specification
├── notes2-markdown-2026-12-29/      # Immutable raw Markdown & WebP archive
├── scripts/                         # Build-time TypeScript ingestion pipeline
├── public/                          # Static assets served at runtime (generated data)
│   ├── data/                        # vocab.json, lessons.json, quizzes.json, etc.
│   └── assets/                      # Substantive .webp diagrams & charts
└── src/
    ├── app/                         # App shell, HashRouter routes, layout
    ├── features/                    # Feature modules (dashboard, flashcards, grammar, etc.)
    ├── lib/                         # Shared utilities (TTS, STT, SM-2, storage)
    └── types/                       # Shared TypeScript interfaces
```

## Routing & Asset Resolution
- **Router:** `HashRouter` from `react-router-dom` ensures `/#/flashcards`, `/#/grammar`, `/#/quizzes`, `/#/dictionary`, `/#/practice`, and `/#/settings` work directly on GitHub Pages without server rewrite rules.
- **Base Path:** `vite.config.ts` resolves `base` from `process.env.GITHUB_REPOSITORY` in GitHub Actions (e.g., `/german-learning-app/`) and `'./'` during local development and previews.
- **Runtime Fetches:** Data files in `public/data/` and images in `public/assets/` are resolved relative to `import.meta.env.BASE_URL` so both `./` and `/<repo>/` builds load cleanly.

## State & Persistence
- No backend server, no authentication, and no external API keys.
- User settings (`theme`, `voiceURI`, `ttsRate`, `ttsPitch`), SM-2 spaced repetition state, completed/bookmarked lessons, streaks, and quiz history persist locally in `localStorage` under a versioned schema (`de_app_v1`) with JSON Export/Import backup.
