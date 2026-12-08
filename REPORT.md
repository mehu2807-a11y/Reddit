# QA & Verification Report (`fold-daily`)

Generated from verified runs in `d:\Hackathons\Reddit\fold-daily`.

## 1. Automated Checks Summary

| Check | Command | Result |
| --- | --- | --- |
| TypeScript | `npm run typecheck` | PASS (`0` errors across `tsconfig.json` & `tsconfig.server.json`) |
| ESLint | `npm run lint` | PASS (`0` errors, `0` warnings across `src`, `tests`, `scripts`, `harness`) |
| Client & Server Build | `npm run build` | PASS (client `dist/client/` + CommonJS `dist/server/index.cjs`) |
| Puzzle Catalog Verification | `npm run verify:puzzles` | PASS (`400` daily `3×3`–`5×5` + `50` unlimited `3×3`–`5×5` + `5` tutorials verified against `findPar`) |
| Unit, Property & API Suite | `npm test` | PASS (`9` test files, `64/64` tests passed) |
| End-to-End & Accessibility | `npm run test:e2e` | PASS (`15/15` Playwright + `@axe-core/playwright` tests across `5` profiles) |

## 2. Test Coverage (`vitest run --coverage`)

- **Overall (`All files`)**: `90.76%` statements / lines, `76.31%` branches, `95.9%` functions
- **`shared/engine/`**: `97.84%` statements / lines, `94.21%` branches, `100%` functions (`fold.ts` `97.05%`, `paper.ts` `99.25%`, `par.ts` `95.65%`, `session.ts` `100%`, `index.ts` `100%`)
- **`shared/`**: `92.99%` statements / lines (`share.ts` `100%`, `streaks.ts` `100%`, `scoring.ts` `92.38%`, `date.ts` `89.36%`, `rng.ts` `88.88%`)
- **`server/routes/`**: `87.77%` statements / lines, `100%` functions (`api.ts` `87.57%`, `internal.ts` `89.47%`)
- **`server/store/memory.ts`**: `88.5%` statements / lines, `89.13%` functions

## 3. Bundle & Asset Budgets

- **Inline Preview (`dist/client/preview.*` + chunk)**:
  - `preview.html`: `0.45 kB` (`0.28 kB` gzip)
  - `preview.css`: `2.84 kB` (`1.03 kB` gzip)
  - `chunks/date-*.js`: `1.18 kB` (`0.64 kB` gzip)
  - `preview.js`: `12.86 kB` (`4.89 kB` gzip)
  - **Total Preview**: `~6.84 kB` gzipped (budget `<= 60 KB`)
- **Expanded Game (`dist/client/game.*` + chunk)**:
  - `game.html`: `0.47 kB` (`0.31 kB` gzip)
  - `game.css`: `23.81 kB` (`5.29 kB` gzip)
  - `chunks/date-*.js`: `1.18 kB` (`0.64 kB` gzip)
  - `game.js`: `286.06 kB` (`87.78 kB` gzip)
  - **Total Game**: `~94.0 kB` gzipped (budget `<= 250 KB`)
- **Bundled Fonts**: `dist/client/fonts/` (`fraunces-latin-600.woff2`, `inter-latin-400.woff2`, `inter-latin-600.woff2`)
- **Server Bundle**: `dist/server/index.cjs` (`3,239.24 kB`, zero static puzzle JSON bundle)
- **App Icon**: `assets/icon-1024.png` (`1024×1024`, 4-channel PNG)
- **Secret Leak Guard**: `tests/server/api.test.ts` scans `dist/client/*.js` case-insensitively and verifies `"solution"` never appears (`64/64` passed).

## 4. Playwright E2E, Visual QA & Live Verification

- Executed across `mobile-360-light`, `mobile-390-dark`, `tablet-768-light`, `desktop-1280-dark`, and `reduced-motion`:
  - Zero horizontal overflow (`scrollWidth <= innerWidth`) and zero preview vertical scroll (`scrollHeight <= clientHeight`).
  - All visible buttons verified `>= 44×44` px, including single-line bottom toolbar buttons, mode switcher pills, and `Fold over` / `Tuck under` swipe mode pill.
  - Zero serious/critical `axe-core` contrast or ARIA violations across preview, tutorial, board, unlimited mode, result, share, leaderboard, settings, delete data, and monkey tests.
  - Live QA verified: automatic `Welcome · Step 1 of 3` tutorial on fresh load, daily #1 win + share + streak update, `180°` 3D Flip view (`◂ L | FRONT | R ▸` ↔ `◂ R | BACK | L ▸`), Unlimited `3×3` solve -> live `Unlimited` leaderboard update -> `Next puzzle →` to `4×3`, and clean reset back to tutorial via `Delete my game data`.

## 5. Devvit Web & Hackathon Compliance

- `devvit.json` conforms to `https://developers.reddit.com/schema/config-file.v1.json`.
- Zero external runtime fetches (`permissions.http.enable: false`, bundled fonts).
- `@devvit/cli/0.15.7` confirmed installed (`npx devvit upload` / `npx devvit install`).
- Repo includes `.gitignore` and MIT `LICENSE`. Interactive `npx devvit login` and `npx devvit upload` intentionally left for maintainer Reddit account.
