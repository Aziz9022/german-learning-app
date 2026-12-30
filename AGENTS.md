# AGENTS.md

## App Overview
A free, static, client-side German learning web app hosted on GitHub Pages for the owner and collaborating friends.
Built from the local Markdown archive `notes2-markdown-2026-12-29` (452 `.md` files, 884 `.webp` images) parsed at build time into structured, enriched JSON datasets.
Features warm, inviting light-first UI (with balanced dark mode) covering Flashcards, Full Grammar, Quizzes & Fill-in-the-Blanks, Internal Dictionary, Local TTS with Voice Selector, Speech-to-Text, and a Zero-Key Preset Guided Tutor Bot.
All user progress, streaks, bookmarks, and preferences persist locally in the browser (`localStorage` / `IndexedDB`) with JSON Export/Import backup.
Zero backend server, zero paid APIs, and zero private API keys in frontend code.

## Read First
Read `docs/SPEC.md` before planning any feature.

## Documentation Set (MEDIUM Project)
- `README.md` (setup, local dev, GitHub Pages deploy)
- `PROJECT_STATUS.md` (done, in progress, blocked, next)
- `docs/SPEC.md` (full product specification and acceptance criteria)
- `docs/ARCHITECTURE.md` (feature layout, state, routing, build pipeline)
- `docs/DATA_PIPELINE.md` (rules for cleaning `notes1`–`note6` into JSON)
- `CHANGELOG.md` (notable updates)
- Short `README.md` inside each major feature module and `scripts/`

## Chosen Stack & Commands
- Framework: React + TypeScript + Vite (static SPA for GitHub Pages)
- Styling: Tailwind CSS (warm light-first palette + balanced dark mode)
- Icons: Lucide React (or TO BE CONFIRMED during setup)
- Routing: HashRouter (`react-router-dom`) or Vite `base: '/<repo-name>/'` (TO BE CONFIRMED)
- Audio: Browser-native Web Speech API (`speechSynthesis` for TTS, `SpeechRecognition` for STT)
- Storage: `localStorage` / `IndexedDB` (zero backend)
- Data Pipeline: Node.js or Python build-time scripts in `scripts/` (TO BE CONFIRMED)

Commands (TO BE CONFIRMED after project initialization):
- Install: `npm install`
- Run dev: `npm run dev`
- Build data pipeline: `npm run build:data` (TO BE CONFIRMED)
- Type check: `npx tsc --noEmit`
- Lint: `npm run lint`
- Test: `npm test`
- Build production: `npm run build`
- Preview build: `npm run preview`

## App-Specific & Business Rules
- Keep all code and assets compatible with static **GitHub Pages** hosting (relative/base-safe asset paths, no server routes, no Node runtime in browser).
- Do NOT integrate NeuTTS or any Python/cloud TTS server. Use browser Web Speech API (`speechSynthesis`) with a Voice Settings selector listing available `de-DE` voices, rate/pitch sliders, and a test button.
- Do NOT add live LLM API calls or embed API keys anywhere in frontend code. The Teacher Bot MUST be a zero-key preset guided tutor using structured dialogues, grammar hints, and answer-key feedback.
- Treat `notes2-markdown-2026-12-29/` as immutable raw source data. Never delete or overwrite original raw files; output cleaned JSON datasets into `src/data/` or `public/data/`.
- Strip dead ebook `.html#filepos...` anchors during ingestion. Preserve `.webp` image references cleanly using Vite/public asset paths.
- Keep the UI warm, vibrant, and inviting—avoid gloomy pure-black or overly clinical layouts.

## Baseline Rules
## How to work
- Inspect the existing code, docs and git status before changing anything.
- For large or risky tasks, show a plan and wait for approval. For small safe fixes, just do them.
- Ask when an essential requirement is unclear. Never invent business rules, APIs, data or credentials.
- Build one small, working slice at a time. Preserve working features. No unrelated refactoring.
- Do not change framework, database, auth provider or major dependency without approval.
- Never delete files, reset or drop data, rewrite git history, deploy or spend money without approval.
- If you find a serious existing defect or a conflict with security or data safety, tell me and propose a safe fix.

## Architecture and code
- Organise by feature. Separate UI, business logic, data access, integrations and configuration.
- Follow the framework's conventions. Reuse existing code and libraries before adding new ones.
- Prefer simple solutions. No circular dependencies, duplicated business rules, giant files, dead code or unexplained magic values.
- Use types and descriptive names. Comment the reason, not the obvious.
- No mock or placeholder logic in production paths unless I ask.

## UI/UX
- One design system for spacing, type, colour and components.
- Responsive on every target device. Accessibility target for web: WCAG 2.2 AA.
- Handle loading, empty, success, error, disabled, offline and permission-denied states where relevant.
- Clear validation messages, keep user input after errors, prevent double submit, confirm destructive actions.

## Data and API
- Define relationships, constraints, indexes and ownership. Use safe, reversible migrations and back up before risky ones.
- Validate on the server. Use consistent API responses and status codes.
- Paginate large lists. Handle transactions, concurrency, timeouts, retries and duplicate requests.
- Store times in UTC; handle currency and local formats correctly.

## Security and privacy
- Enforce authentication and permissions on the server, with least privilege.
- Protect against injection, XSS, CSRF, access to other users' records and unsafe uploads. Rate limit sensitive actions.
- Keep secrets in environment or secret storage, never in code, git or logs.
- Collect only necessary data. Check new dependencies for known vulnerabilities.

## Testing and done
- Add tests for success, invalid input, edge cases, unauthorised access and failures, in proportion to risk.
- Run formatter, linter, type check, tests and build. Check the changed screens in a browser or emulator.
- Fix what you broke. Never claim something passed unless you ran it.
- A feature is done only when its acceptance criteria are met and verified.

## Memory across sessions
- At the start: read README.md, PROJECT_STATUS.md, the relevant spec section and module README.
- The code shows what exists; the spec shows what is wanted. Report mismatches.
- At the end: update affected docs, PROJECT_STATUS.md (done, in progress, blocked, next) and record important decisions.
- Document only what really exists. A README is needed for major modules, not every folder.
- Final report for each task: What changed, files touched, commands run with results, docs updated, what is not done or not verified.
