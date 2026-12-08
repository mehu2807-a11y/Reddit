# Fold (`fold-paper`)

**A tactile daily origami puzzle for Reddit built on Devvit Web.**

Swipe across a two-sided sheet of dyed paper—or tap any dashed crease—to fold halves **over** onto the front or **tuck under** behind the sheet until your visible tiles match today's pattern in as few folds as possible.

- **Reddit App Listing**: https://developers.reddit.com/apps/fold-paper
- **Public Subreddit**: https://www.reddit.com/r/fold_paper_dev
- **Repository**: https://github.com/mehu2807-a11y/Reddit

---

## Screenshots

| Feed Preview Card | Active Play (Cutting Mat) | Dark Mode Studio | Scorecard & Hanko Seal |
| :---: | :---: | :---: | :---: |
| ![Feed preview](docs/screenshots/preview-card.png) | ![Gameplay light](docs/screenshots/gameplay-light.png) | ![Gameplay dark](docs/screenshots/gameplay-dark.png) | ![Scorecard light](docs/screenshots/scorecard-light.png) |

---

## How to Play

1. **Swipe or tap creases**: Drag across any dashed crease line to preview a fold and release to settle it onto the sheet.
2. **Fold over / Tuck under**: Toggle modes below the board (or hold `Shift` on desktop) to land the flap on top or tuck it underneath.
3. **Flip view (`rotateY(180deg)`)**: Spin the paper horizontally (`◂ L | FRONT | R ▸` ↔ `◂ R | BACK | L ▸`) anytime to inspect underside colors without spending a fold.
4. **Beat Par & Climb**: Every daily and unlimited board has an exact breadth-first minimal par. Finish at par for 3 stars, grow your UTC streak with freeze shields, leave a spoiler-free comment note on the post thread, or jump into **Unlimited mode** (`3×3` through `5×5`) to climb the live leaderboards.

---

## Key Features

- **Focused Zero-Scroll Feed Card**: Compact inline preview (`preview.html`) launches straight into active play (`game.html`) with no multi-screen gates—only an inline crease swipe guide on your very first fold.
- **Origami Studio & Cutting-Mat Craft**: Custom mitered SVG icons, cardstock plates with folded dog-ear corners, woodblock pigments with colorblind-safe patterns (dots, stripes, solid, katazome indigo triangles, back-side weave & corner fold), tactile press buttons, desktop shortcut strip (`[U]`, `[R]`, `[F]`, `[Shift]`, `[1–4]`), procedural Web Audio foley, and synced light/dark themes using bundled `Fraunces` & `Inter` WOFF2 fonts (`permissions.http.enable: false`).
- **Procedural Puzzle Engine (`src/server/puzzles/generator.ts`)**: Deterministic daily boards scaling from `3×3` to `5×5` plus progressive Unlimited puzzles verified against an exact BFS `findPar` solver.
- **Community-First Reddit Integration**: Automated daily UTC posts, Redis streak + freeze persistence (`RedisFoldStore`), unified Result Card with Studio Hanko verdict seal and inline thread comment sharing (`runAs: 'USER'`), optional rank flair sync (`Fold · Rank`), practice archives, and one-tap data deletion.

---

## Project Layout

- `devvit.json` — Devvit Web app manifest (`preview.html`, `game.html`, `dist/server/index.cjs`)
- `src/shared/` — Origami fold engine (`fold.ts`, `paper.ts`, `par.ts`, `session.ts`), RNG, scoring, dates, streaks, share formatting
- `src/server/` — `@devvit/web/server` HTTP handlers, procedural puzzle generator, `RedisFoldStore` / `MemoryFoldStore`
- `src/client/` — Inline preview (`preview.ts`), React game (`game.tsx`, `components/`), Web Audio foley, bundled local fonts
- `harness/` — Local dev server (`server.ts`, `/harness` QA state controls)
- `tests/` — Vitest unit/property/API tests + Playwright & `@axe-core/playwright` E2E suite

---

## Local Development & Verification

```bash
npm install
npm run dev:harness      # Local server at http://127.0.0.1:3001/game.html
npm run typecheck        # Client & server TypeScript checks
npm run lint             # ESLint across src, tests, scripts, harness
npm run build            # Build dist/client/ and dist/server/index.cjs
npm run verify:puzzles   # Verify 400 daily, 50 unlimited, and tutorial puzzles
npm test                 # Vitest suite with coverage
npm run test:e2e         # Playwright + axe-core checks across desktop & mobile
```

---

## Deploy on Reddit (Devvit)

```bash
npx devvit login
npm run build
npx devvit upload --bump=patch
npx devvit install r/fold_paper_dev
```
