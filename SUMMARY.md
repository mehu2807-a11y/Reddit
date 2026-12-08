# Summary (`fold-daily`)

`fold-daily` is complete, verified, and packaged for Reddit Devvit Web + Game of the Day 2026 hackathon submission.

## Key Capabilities Shipped

- **Swipe-to-Fold + Crease-Tap Gameplay**: Direct paper swipe gesture (`resolveSwipeFold` in `src/shared/engine/fold.ts`) with real-time 3D lift, ghost landing outlines, directional pill (`Fold right over ←`), and `Fold over` / `Tuck under` toggle (`Shift`/`Alt` invert on desktop), alongside accessible `44×44` px crease handles (`FoldSheet.tsx`) and keyboard controls (`1–4`, `Z`/`Ctrl+Z`, `R`, `F`, `Esc`).
- **True 2-Sided 3D Flip View + Multi-Cell Flap Fix**: `180°` horizontal 3D flip animation (`.paper-card-3d`) with tracked edge orientation tabs (`◂ L | FRONT | R ▸` → `◂ R | BACK | L ▸`) and fixed `getFlapBackGrid` row/col back-face ordering for multi-column/multi-row folds.
- **First-Time Interactive Tutorial**: Server-backed first-visit gating (`Welcome · Step 1 of 3` in `TutorialView.tsx`) that launches cleanly for every new user regardless of prior browser `localStorage`, plus one-tap **Delete my game data** reset.
- **Zero-Scroll Inline Preview + Fast Load**: Vanilla TS/CSS inline feed card (`preview.js` + CSS + HTML + chunk `~6.84 KB` gzipped vs `60 KB` budget); expanded game (`game.js` `~87.78 KB` gz + `game.css` `~5.29 KB` gz vs `250 KB` budget) with local bundled `Fraunces` & `Inter` WOFF2 fonts and `permissions.http.enable: false`.
- **Unlimited Procedural `3×3`–`5×5` Puzzles + Live Leaderboards**: Deterministic runtime puzzle generation in `src/server/puzzles/generator.ts` (zero static JSON bundle) powers infinite daily days and endless progressive `3×3 → 4×3 → 4×4 → 5×4 → 5×5` levels (`Next puzzle →`), updating `fold:all:lb` and `fold:w:<week>:lb` live on every solve.
- **Reliable Production Devvit Server & Harness**: Schema-valid `devvit.json`, CJS server bundle `dist/server/index.cjs` (`3,239.24 kB`) built with `@devvit/web/server`, isolated `:progress` (30/s) vs `:submit` (10/s) rate-limit buckets, real-time ticking mock harness clock (`harness/server.ts`), automatic submit retry + `ResultCard` fallback, `.gitignore`, MIT `LICENSE`, and complete docs.

## Remaining Maintainer Steps (Interactive Reddit Auth Only)

1. Run `npx devvit login` and `npx devvit upload` from `d:\Hackathons\Reddit\fold-daily`.
2. Install on a `< 200` member public test subreddit (or private with `dr-admin-approve`), create today's post via moderator menu, record a `<= 55s` demo video, fill the developer feedback survey, and submit at `redditgameofday2026.devpost.com` before **December 8, 2026 at 6:00 PM PST** (full walkthrough in [SUBMISSION.md](./SUBMISSION.md)).
