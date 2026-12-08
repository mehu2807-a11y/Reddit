# Devpost Submission Packet (`fold-paper`)

- **Hackathon**: Reddit Game of the Day 2026 (`redditgameofday2026.devpost.com`)
- **Deadline**: December 8, 2026 at 6:00 PM PST
- **Project Name**: Fold
- **Tagline**: Daily tactile origami puzzles inside Reddit posts
- **Current Uploaded App Version**: `0.0.5` (`fold-paper` on `r/fold_paper_dev`)
- **Built With**: `devvit`, `typescript`, `react`, `vite`, `vitest`, `playwright`, `svg`, `web-audio`

---

## Copy-Paste Links for Devpost

- **App Directory / Developer Page**: `https://developers.reddit.com/apps/fold-paper`
- **Public Subreddit**: `https://www.reddit.com/r/fold_paper_dev`
- **Demo Post Link**: *(Open `https://www.reddit.com/r/fold_paper_dev`, create/open today's Fold post, and paste its `https://www.reddit.com/r/fold_paper_dev/comments/.../` URL)*
- **GitHub Repository**: `https://github.com/mehu2807-a11y/Reddit`

---

## Devpost Screenshots Ready to Upload

- Cover / Icon (`1024×1024`): `assets/icon-1024.png`
- Feed Preview Card: `docs/screenshots/preview-card.png`
- Active Play (Light Cutting Mat): `docs/screenshots/gameplay-light.png`
- Active Play (Dark Studio + Keycaps): `docs/screenshots/gameplay-dark.png`
- Collector's Scorecard & Hanko Seal: `docs/screenshots/scorecard-light.png`

---

## About the Project (Copy-Paste Description)

**Fold** turns Reddit posts into a tactile paper-folding puzzle crafted like an independent printmaker's studio desk. Every sheet gives you two-sided colored paper with dashed creases and a target pattern to match in as few folds as possible.

### How It Works
- **Intuitive Onboarding**: The inline feed card launches straight into today's board (`3×3` through `5×5`) with zero wall-of-text setup—only an animated in-board swipe arrow on your first move.
- **Tactile Origami Physics**: **Swipe across any crease** (or tap/press `1–4`) to fold **over** onto the front or **tuck under** behind the sheet, complete with 3D flap flips, stack-depth stamps (`×2`, `×3`), underside paper weave, and `Flip view` (`rotateY(180deg)`) inspection without spending a move.
- **Crafted Studio Visuals**: Warm cutting-mat grid desk, folded dog-ear cardstock plates, harmonized woodblock pigments with colorblind-safe SVG patterns, procedural Web Audio paper crispness, custom mitered origami icons, synced light/dark themes, and zero external font requests (`Fraunces` & `Inter` bundled locally).
- **Calibrated Daily Loop & Community Engagement**: Deterministic server-generated puzzles verified with an exact breadth-first minimal **par** solver (`scripts/verify-puzzles.ts`). Complete the official sheet once daily for your UTC streak and freeze shield, share a spoiler-free fold summary with an optional thread note right from the unified **Result Card**, or jump into **Unlimited mode** to climb live leaderboards and earn subreddit flair (`Fold · Rank`).

### How We Built It
- **Platform**: Built natively for Reddit with **Devvit Web** (`devvit.json`, `@devvit/web/server`, Redis persistence, scheduled UTC daily post cron, moderator post creation menu actions, and `runAs: 'USER'` comment/flair routes).
- **Deterministic Engine (`src/shared/engine/`)**: Pure functional `PaperState` crease transforms, symmetry-aware BFS minimal `par` solver, and fast-check property invariants (`97.84%` engine test coverage).
- **Verification**: TypeScript strict checks, ESLint, `64/64` Vitest tests, and `15/15` Playwright + `@axe-core/playwright` E2E checks across mobile (`360×640`, `390×844`), tablet (`768×1024`), desktop (`1280×720`/`800`), dark mode, and reduced motion.

---

## Demo Video Shot List (`<= 55s`)

1. **0:00–0:08 — Feed Preview Card**: Open `r/fold_paper_dev`, show the compact zero-scroll inline specimen card (`Fold #1`, `Target` vs. `Sheet 3×3`), and click **Play**.
2. **0:08–0:18 — Immediate Onboarding**: Land straight on the cutting mat with the animated swipe coach arrow across the crease and swipe to execute Fold 1.
3. **0:18–0:36 — Tuck Under & 3D Flip View**: Toggle `Fold over` / `Tuck under`, flip the sheet 180° (`Flip view`) to check back-face weave colors, flip back, and finish at **Par**.
4. **0:36–0:48 — Unified End Card & Unlimited Mode**: Highlight the 3 origami stars, **Studio Hanko Stamp (`PERFECT`)**, streak/career tickets, inline spoiler-free thread comment box, and jump into **Unlimited mode** + live leaderboard.
5. **0:48–0:55 — Closing Frame**: Show `Fold` icon (`assets/icon-1024.png`) and subreddit `r/fold_paper_dev`.
