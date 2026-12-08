# Fold Daily (`fold-daily`)

**Tactile origami pattern-folding daily puzzle built for Reddit Devvit Web.**

Swipe across a two-sided sheet of colored paper—or tap any dashed crease—to fold halves **over** onto the front or **tuck under** behind the sheet until your visible pattern matches today’s target in as few folds as possible.

---

## How to Play

1. **Zero-wall intuitive onboarding**: First-time players land straight on Today’s puzzle with an animated in-board contextual swipe coach (`Drag across a crease (or tap) to fold`) that dismisses after the first move (plus an optional 3-step interactive tutorial inside `? How to play`).
2. **Swipe to fold (or tap a crease)**:
   - **Drag directly across the paper** left/right or up/down past `14px` to preview the moving flap with live 3D lift, dashed landing outlines, and directional pill (`Fold right over ←` / `Tuck bottom under ↑`); release past `24px` to commit the fold.
   - Switch between **`Fold over`** and **`Tuck under`** below the sheet (or hold `Shift`/`Alt` while dragging on desktop), or tap any dashed crease grip handle (`44×44` px) / line to choose from valid folds only.
3. **Flip view (`rotateY(180deg)`)**: Press **Flip view** anytime to physically turn the whole paper 180° horizontally with tracked edge orientation tabs (`◂ L | FRONT | R ▸` → `◂ R | BACK | L ▸`) to inspect hidden underside colors and stack layers without spending a move.
4. **Beat Par**: Par is mathematically optimal via exact breadth-first search across all procedural boards (`3×3` through `5×5`). Hit par for **3 stars**, `+1` for **2 stars**, `+2+` for **1 star**, grow your daily UTC streak with freeze protection, or switch to **∞ Unlimited** to keep solving endless `3×3 → 4×3 → 4×4 → 5×4 → 5×5` puzzles and climb the live Leaderboard.

---

## Key Features

- **Tactile Paper Studio UI**: Warm graph-paper desk (`#F6F1E7` light / `#1A1815` night desk), 3D CSS paper-flap animations (`420ms cubic-bezier(0.2, 0.7, 0.2, 1)`), synthesized Web Audio paper swish + win chime, optional haptics, and crisp `150ms` crossfade reduced-motion mode.
- **Accessible by Default**: Colorblind-safe SVG tile patterns (Coral dots, Teal stripes, Sun solid, Ink triangles), corner peel indicators + paper-grain texture on back faces, stack-depth shadows & badges (`×2`, `×3`), high-contrast pattern option, keyboard shortcuts (`1–4` in FoldSheet, `Z`/`Ctrl+Z` undo, `R` reset, `F` flip view, `Esc` close), WCAG AA `>= 4.5:1` contrast, `>= 44×44` px targets, and zero critical/serious `axe-core` violations.
- **Ultra-Light Inline Preview & Zero-Network Client**: Zero-React feed card (`preview.html` + `preview.js` + `preview.css`, `~6.8 KB` total gzipped) with Target vs. Paper mini-grids and instant zero-scroll Play CTA; local bundled SIL OFL `Fraunces` & `Inter` WOFF2 fonts with `permissions.http.enable: false`.
- **Reddit Social Loop & Live Unlimited Mode**: Daily automated midnight-UTC posts via Devvit scheduler, idempotent install trigger & moderator menus (`Create today's puzzle post`, `Create practice archive post`), endless procedural `3×3 → 5×5` Unlimited puzzles (`GET /api/unlimited/next`, `POST /api/unlimited/submit`), 4 live-updating leaderboards (`Today`, `Unlimited`, `This week`, `Streaks`), community score histogram, optional user-context spoiler-free comment sharing (`runAs: 'USER'`), optional rank flair sync (`Fold · Rank`), practice/archive boards, and one-tap **Delete my game data**.

---

## Project Structure

- `devvit.json` — Devvit Web manifest (`preview.html` tall entrypoint + `game.html` expanded entrypoint + `dist/server/index.cjs`)
- `src/shared/` — Deterministic origami engine (`fold.ts` including `resolveSwipeFold`, `paper.ts`, `par.ts`, `session.ts`), seeded RNG, date helpers, scoring/ranks, streaks, spoiler-free share builder
- `src/server/` — `@devvit/web/server` CommonJS router (`index.ts`), Zod-validated routes (`routes/api.ts`, `routes/internal.ts`), `RedisFoldStore`, `MemoryFoldStore`, runtime procedural puzzle generator (`puzzles/generator.ts` — no static puzzle JSON bundle)
- `src/client/` — Standalone preview (`preview.html`, `preview.ts`, `preview.css`), React game (`game.tsx`, `styles.css`, `components/`), procedural Web Audio (`audio/sound.ts`), bundled WOFF2 fonts (`public/fonts/`)
- `assets/` — Custom origami app icon (`icon.svg`, `icon-1024.png`), local font CSS
- `harness/` — Local standalone dev/QA harness server (`server.ts`, `index.html`) simulating logged-in/logged-out/error/rollover/archive states
- `scripts/` — Deterministic puzzle generator (`puzzle-generator.ts`) and optimal BFS verifier (`verify-puzzles.ts`)
- `tests/` — Vitest unit, property, & API suite + Playwright + `@axe-core/playwright` E2E suite

---

## Commands

```bash
# Install dependencies (from fold-daily/)
npm install

# Run local standalone QA/playtest harness (http://127.0.0.1:3001/game.html)
npm run dev:harness

# Typecheck client & server
npm run typecheck

# Lint all TypeScript/TSX sources
npm run lint

# Build dist/client/ and CommonJS server dist/server/index.cjs
npm run build

# Verify 400 daily puzzles + 50 unlimited 3x3–5x5 puzzles + 5 tutorials against optimal BFS par
npm run verify:puzzles

# Run Vitest unit, property, & server API suite with coverage
npm test

# Run Playwright E2E + axe-core accessibility across 5 profiles
npm run test:e2e
```

---

## Deploying to Reddit

```bash
npx devvit login
npm run build
npm run upload
npx devvit install <your-test-subreddit>
```
