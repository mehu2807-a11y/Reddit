# Devpost Hackathon Submission Packet (`fold-daily`)

- **Hackathon**: Reddit Game of the Day 2026 (`redditgameofday2026.devpost.com`)
- **Deadline**: December 8, 2026 at 6:00 PM PST
- **Project Name**: Fold Daily
- **Tagline (45 chars, <= 60 limit)**: Daily tactile origami puzzles inside Reddit posts
- **Built With Tags**: `devvit`, `typescript`, `react`, `vite`, `vitest`, `playwright`, `svg`, `web-audio`

---

## About the Project (Devpost Project Story — ~365 words)

**Fold** turns Reddit posts into a warm tabletop origami puzzle every single day. Each daily board gives you a two-sided colored sheet of paper with dashed fold creases and a target pattern to match in as few folds as possible.

Instead of dropdowns or text menus, you interact directly with the paper: **swipe across the sheet** (or tap any dashed crease) to watch the moving flap lift in real time with ghost landing outlines, then fold **over** onto the front or **tuck under** behind the sheet. A crisp 3D paper-flap flip settles the fold, swapping front and back faces and updating stack thickness badges (`×2`, `×3`). Any time you want to plan ahead, press **Flip view** to spin the entire paper sheet 180° horizontally with edge orientation tabs (`◂ L | FRONT | R ▸` → `◂ R | BACK | L ▸`) so you can inspect hidden underside tiles without spending a move.

Every daily board and every endless puzzle (`3×3` through `5×5`) is procedurally generated on the server with deterministic seeding and proven minimal **par** via an exact breadth-first solver—requiring zero static puzzle bundles in client or server builds. Solve Today’s official board once per day to build your streak, then hit **Next puzzle →** / **∞ Unlimited** to keep solving `3×3 → 4×3 → 4×4 → 5×4 → 5×5` boards continuously while climbing the live-updating Leaderboard.

Built from the ground up for **Devvit Web**, Fold separates an ultra-light vanilla TypeScript/CSS inline feed preview (`~6.8 KB` total gzipped, zero React, zero scroll, displaying date, attribution, paper size, par, and streak) from the full interactive webview (`~94 KB` gzipped). First-time visitors launch straight into meaningful play on Today’s sheet with an unobtrusive animated swipe coach right across the crease (plus an optional 3-step interactive sandbox in `? How to play`), and every screen supports colorblind-safe SVG patterns, custom tactile toggle switches, keyboard shortcuts (`1–4`, `U`, `R`, `F`, `Esc`), procedural Web Audio foley, light & night-desk dark themes, reduced-motion crossfades, and bundled local `Fraunces` + `Inter` fonts with zero external HTTP calls (`permissions.http.enable: false`).

On the backend, a `@devvit/web/server` CommonJS server backed by Redis powers midnight-UTC automated posts, checkpoint persistence, server-verified unlimited puzzle progression (`3×3 → 5×5`), live-updating daily/unlimited/weekly/streak leaderboards (`fold:all:lb`, `fold:w:<week>:lb`), streak freezes, optional user rank flair (`Fold · Rank`), and a single cohesive Result Card featuring career stats, streak pills, inline one-tap spoiler-free comment sharing (`runAs: 'USER'`), subreddit follow prompt, DNF optimal sequence replays, and one-tap **Delete my game data**.

---

## <= 55-Second Demo Video Shot List

1. **0:00–0:07 — Feed Preview Card**: Show Fold inline post preview (`Fold #1 · Tue, Dec 1 · r/...`, Target vs. Paper mini-grids, zero scroll) and click **Play today's puzzle**.
2. **0:07–0:16 — Contextual First-Time Onboarding**: Land straight into Today’s #1 paper with the animated swipe coach overlay across the crease, then swipe/drag to watch the fold settle immediately.
3. **0:16–0:34 — Tactile Swipe-to-Fold & 3D Flip View**: Drag on Puzzle #1 to show live 3D lift + ghost destination, release `Tuck under`, click **Flip view** (`180°` card rotation + `◂ R | BACK | L ▸` edge markers), flip back, and swipe right-to-left `Fold over` to solve at **Par 2**!
4. **0:34–0:48 — Unified End Card & Unlimited Loop**: Show the cohesive Result Card (3 gold stars, Streak + Career ★, community histogram, inline **Share result** comment preview, subreddit join CTA) and hit **Play Unlimited** (`3×3 → 4×3 → 4×4 → 5×4 → 5×5`) + live Leaderboard.
5. **0:48–0:55 — End Slate**: Display `Fold Daily` app icon (`assets/icon-1024.png`) + callout: *"New optimal daily origami puzzle every midnight UTC inside Reddit."*

---

## Devpost Submission Checklist & Step-by-Step Guide

Complete these steps in order from `d:\Hackathons\Reddit\fold-daily`:

1. **Authenticate Devvit CLI (interactive Reddit OAuth)**
   ```bash
   npx devvit login
   ```
2. **Verify App Name & Upload to Reddit Developer Platform**
   *(Note: If `"fold-daily"` in `devvit.json` is already claimed globally on Reddit by another developer, pick a unique slug like `"fold-daily-2026"` in `devvit.json` first and rebuild before uploading.)*
   ```bash
   npm run build
   npx devvit upload
   ```
   - This creates your **Reddit App Link**: `https://developers.reddit.com/apps/<your-app-name>`.
3. **Install & Create a Live Demo Post in a Test Subreddit (`< 200` subscribers)**
   ```bash
   npx devvit install <your-test-subreddit>
   ```
   - Open your test subreddit on Reddit, open the **subreddit moderator menu** (`...`), and run **Create today's puzzle post** (and optionally **Create practice archive post**).
   - **Important Judge Access Rule**: Either keep your test subreddit **public** (`< 200` subscribers), OR if private, install Reddit's **`dr-admin-approve`** app on the test subreddit so Devpost/Reddit judges can view the live **Demo Post Link**.
4. **Record Video & Push Code Repo (Recommended)**
   - Upload your `<= 55s` demo video to YouTube (Unlisted/Public) or Vimeo.
   - Push clean repo (`git init && git add . && git commit -m "Initial Fold Daily submission"`, protected by `.gitignore` + `LICENSE`).
5. **Fill Required Survey & Submit on Devpost**
   - Fill out the Reddit Hackathon Developer Feedback Survey required by official rules.
   - Submit on `redditgameofday2026.devpost.com` before **December 8, 2026 at 6:00 PM PST** using:
     - **App Link**: `https://developers.reddit.com/apps/<your-app-name>`
     - **Demo Post Link**: `https://www.reddit.com/r/<your-test-subreddit>/comments/...`
     - **Video Link** & **GitHub Repository Link** + Story/Built-With copy above.
