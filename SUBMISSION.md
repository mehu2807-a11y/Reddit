# Devpost Submission Packet (`fold-paper`)

- **Hackathon**: Reddit Game of the Day 2026 (`redditgameofday2026.devpost.com`)
- **Deadline**: December 8, 2026 at 6:00 PM PST
- **Project Name**: Fold
- **Tagline**: Daily tactile origami puzzles inside Reddit posts
- **Built With**: `devvit`, `typescript`, `react`, `vite`, `vitest`, `playwright`, `svg`, `web-audio`

---

## About the Project

**Fold** turns Reddit posts into a warm tabletop paper-folding puzzle every single day. Each board gives you a two-sided sheet of colored paper with dashed fold creases and a target pattern to match in as few folds as possible.

Interact directly with the paper: **swipe across any crease** (or tap it) to watch the flap lift with ghost landing outlines, then fold **over** onto the front or **tuck under** behind the sheet. A crisp 3D flap flip settles the fold, swapping front and back colors and updating stack depth badges (`×2`, `×3`). Whenever you want to plan ahead, press **Flip view** to spin the whole sheet 180° horizontally (`◂ L | FRONT | R ▸` → `◂ R | BACK | L ▸`) and inspect hidden underside colors without spending a fold.

Every daily sheet and every endless puzzle (`3×3` through `5×5`) is generated deterministically on the server with proven minimal **par** via an exact breadth-first solver. Solve today's official sheet once per day to grow your UTC streak and freeze shield, share your spoiler-free score directly into the post comments from a single compact Result Card, or switch to **Unlimited mode** to keep solving consecutive sheets and climb live career leaderboards.

---

## Demo Video Shot List (`<= 55s`)

1. **0:00–0:08 — Feed Preview Card**: Open `r/fold_paper_dev`, show the compact zero-scroll inline card (`Fold #1`, Target vs. Paper mini-grids, subreddit attribution) and tap **Play**.
2. **0:08–0:18 — Immediate Onboarding**: Land straight on today's sheet with the animated swipe hint right across the crease and swipe to make fold 1.
3. **0:18–0:36 — Swipe-to-Fold & 3D Flip View**: Toggle `Fold over` / `Tuck under`, flip the paper 180° to inspect the underside, flip back, and finish at **Par**.
4. **0:36–0:48 — Unified End Card & Unlimited Mode**: Show stars, streak/career pills, inline spoiler-free comment share preview, and launch **Unlimited mode** (`3×3 → 4×3`) + live leaderboard.
5. **0:48–0:55 — Closing Frame**: Show `Fold` icon (`assets/icon-1024.png`) on the warm paper desk.

---

## Live Links (`fold-paper`)

- **App Directory Link**: `https://developers.reddit.com/apps/fold-paper`
- **Public Subreddit**: `https://www.reddit.com/r/fold_paper_dev` *(copy the specific post URL for Demo Post Link)*
- **GitHub Repository**: `https://github.com/mehu2807-a11y/Reddit`
