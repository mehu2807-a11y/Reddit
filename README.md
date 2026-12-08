# Fold (`fold-paper`)

**A tactile daily origami puzzle for Reddit built on Devvit Web.**

Swipe across a two-sided colored sheet—or tap any dashed crease—to fold halves **over** onto the front or **tuck under** behind the sheet until your visible tiles match today's pattern in as few folds as possible.

---

## How to Play

1. **Swipe or tap creases**: Drag across any dashed crease line to preview a fold and release to settle it cleanly onto the sheet.
2. **Fold over / Tuck under**: Switch modes below the board (or hold `Shift` on desktop) to place the folded flap on top or slide it underneath.
3. **Flip view (`rotateY(180deg)`)**: Inspect underside tile colors anytime without spending a move.
4. **Beat Par & Climb**: Every daily and unlimited board has an exact breadth-first minimal par. Hit par for 3 stars, build your UTC streak with freeze shields, share spoiler-free scores in thread comments, or switch to Unlimited mode (`3×3` through `5×5`) to keep climbing the live leaderboards.

---

## Features

- **Zero-scroll Feed Preview & Expanded Board**: Compact inline feed preview (`preview.html`) launches straight into the full interactive game (`game.html`) with no multi-screen gates—only an animated in-board swipe cue on your very first fold.
- **Accessible Tabletop Craft**: Colorblind-safe SVG patterns (dots, stripes, solid, triangles) paired with back-face paper grain, stack-depth badges (`×2`, `×3`), high-contrast outlines, keyboard shortcuts (`1–4`, `U`, `R`, `F`, `Esc`), procedural Web Audio foley, and light/dark themes using bundled `Fraunces` & `Inter` WOFF2 fonts (`permissions.http.enable: false`).
- **Procedural Puzzle Engine (`src/server/puzzles/generator.ts`)**: Deterministic daily boards scaling from `3×3` to `5×5` plus endless progressive Unlimited rounds verified with exact `findPar`.
- **Reddit Integration**: Automated daily UTC posts, Redis streak + freeze persistence (`RedisFoldStore`), inline spoiler-free comment sharing (`runAs: 'USER'`), optional rank flair sync (`Fold · Rank`), practice archives, and one-tap data deletion.

---

## Project Layout

- `devvit.json` — Devvit Web app manifest (`preview.html` + `game.html` + `dist/server/index.cjs`)
- `src/shared/` — Origami physics (`fold.ts`, `paper.ts`, `par.ts`, `session.ts`), RNG, scoring, dates, streaks, share formatting
- `src/server/` — `@devvit/web/server` HTTP handlers, procedural puzzle generator, `RedisFoldStore` / `MemoryFoldStore`
- `src/client/` — Inline preview (`preview.ts`), React game (`game.tsx`, `components/`), Web Audio foley, bundled local fonts
- `harness/` — Local dev server (`server.ts`, `/harness` QA controls)
- `tests/` — Vitest unit/property/API tests + Playwright & `axe-core` E2E suite

---

## Commands

```bash
npm install
npm run dev:harness      # Local preview at http://127.0.0.1:3001/game.html
npm run typecheck        # Client & server TypeScript checks
npm run lint             # ESLint across src, tests, scripts, harness
npm run build            # Build dist/client/ and dist/server/index.cjs
npm run verify:puzzles   # Verify procedural daily & unlimited puzzles against findPar
npm test                 # Vitest suite with coverage
npm run test:e2e         # Playwright + axe-core checks across desktop & mobile
```

---

## Deploy with Devvit

```bash
npx devvit login
npm run build
npx devvit upload
```
