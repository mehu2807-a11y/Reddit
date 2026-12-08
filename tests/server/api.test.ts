import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  generateDailyPuzzle,
  generateUnlimitedPuzzle,
} from '../../src/server/puzzles/generator';
import {
  deleteDataHandler,
  initHandler,
  leaderboardHandler,
  officialGetProgressHandler,
  officialProgressHandler,
  officialStartHandler,
  officialSubmitHandler,
  practiceSubmitHandler,
  settingsHandler,
  shareHandler,
  statsHandler,
  unlimitedNextHandler,
  unlimitedSubmitHandler,
  type RedditApiAdapter,
} from '../../src/server/routes/api';
import {
  createArchivePost,
  createDailyPost,
  type InternalRedditAdapter,
} from '../../src/server/routes/internal';
import { MemoryFoldStore } from '../../src/server/store/memory';

describe('Fold API & Internal Routes', () => {
  let nowMs: number;
  let store: MemoryFoldStore;
  let flairText: string | null;
  let comments: { id: string; text: string; runAs?: string }[];
  let postsCreated: number;
  let stickyDistinguished: boolean;
  let reddit: RedditApiAdapter;
  let internalReddit: InternalRedditAdapter;

  beforeEach(async () => {
    nowMs = Date.parse('2026-12-01T10:00:00.000Z');
    store = new MemoryFoldStore(() => nowMs);
    flairText = null;
    comments = [];
    postsCreated = 0;
    stickyDistinguished = false;

    reddit = {
      submitComment: (opts) => {
        const entry = { id: `t1_c${comments.length + 1}`, text: opts.text, runAs: opts.runAs };
        comments.push(entry);
        return Promise.resolve({ id: entry.id, permalink: `/r/fold_test/comments/post1/${entry.id}` });
      },
      submitCustomPost: () => {
        postsCreated += 1;
        return Promise.resolve({ id: `t3_post${postsCreated}` });
      },
      setUserFlair: (opts) => {
        flairText = opts.text;
        return Promise.resolve();
      },
      removeUserFlair: () => {
        flairText = null;
        return Promise.resolve();
      },
      getCurrentUsername: () => Promise.resolve('paperfan'),
    };

    internalReddit = {
      submitCustomPost: () => {
        postsCreated += 1;
        return Promise.resolve({ id: `t3_post${postsCreated}`, permalink: `/r/fold_test/comments/t3_post${postsCreated}` });
      },
      submitComment: (opts) => {
        const entry = { id: 't1_sticky1', text: opts.text, runAs: opts.runAs };
        comments.push(entry);
        return Promise.resolve({
          id: entry.id,
          distinguish: (makeSticky) => {
            if (makeSticky) stickyDistinguished = true;
            return Promise.resolve();
          },
        });
      },
    };

    await store.setPostPuzzle('t3_p1', 1);
    await store.setDaySticky(1, 't1_sticky1');
  });

  it('returns client-safe puzzle without solution on init', async () => {
    const puzzle1 = generateDailyPuzzle(1);
    const response = await initHandler({
      postData: { puzzleNumber: 1 },
      postId: 't3_p1',
      store,
    });
    expect(response.ok).toBe(true);
    expect(response.data?.puzzleNumber).toBe(1);
    expect(response.data?.puzzle.par).toBe(puzzle1.par);
    expect(response.data?.puzzle).not.toHaveProperty('solution');
    expect(response.data?.user.loggedIn).toBe(false);
  });

  it('rejects authenticated endpoints when logged out', async () => {
    const start = await officialStartHandler({ postId: 't3_p1', store });
    const practice = await practiceSubmitHandler({ postId: 't3_p1', body: { folds: [] }, store });
    const share = await shareHandler({ postId: 't3_p1', store });
    expect(start.error?.code).toBe('NOT_LOGGED_IN');
    expect(practice.error?.code).toBe('NOT_LOGGED_IN');
    expect(share.error?.code).toBe('NOT_LOGGED_IN');
  });

  it('executes full official happy path, rejects double submit, and ignores forged client fields', async () => {
    const puzzle = generateDailyPuzzle(1);
    const start = await officialStartHandler({
      userId: 'u1',
      username: 'alice',
      postId: 't3_p1',
      subredditName: 'fold_test',
      store,
      reddit,
    });
    expect(start.ok).toBe(true);

    // Save mid-run progress and reload
    const progSave = await officialProgressHandler({
      userId: 'u1',
      postId: 't3_p1',
      body: { folds: [puzzle.solution[0]] },
      store,
    });
    expect(progSave.ok).toBe(true);
    const progRead = await officialGetProgressHandler({ userId: 'u1', postId: 't3_p1', store });
    expect(progRead.data?.folds).toHaveLength(1);

    for (let i = 0; i < 15; i += 1) {
      const burst = await officialProgressHandler({
        userId: 'u1',
        postId: 't3_p1',
        body: { folds: [puzzle.solution[0]] },
        store,
      });
      expect(burst.ok).toBe(true);
    }

    nowMs += 4_500;
    // Include forged n and score fields — server must ignore them
    const submit = await officialSubmitHandler({
      userId: 'u1',
      username: 'alice',
      postId: 't3_p1',
      subredditName: 'fold_test',
      body: {
        folds: puzzle.solution,
        n: 999,
        score: 999999,
        stars: 0,
      },
      store,
      reddit,
    });
    expect(submit.ok).toBe(true);
    expect(submit.data?.result.puzzleNumber).toBe(1);
    expect(submit.data?.result.folds).toBe(puzzle.par);
    expect(submit.data?.result.stars).toBe(3);
    expect(submit.data?.result.elapsedMs).toBe(4_500);
    expect(submit.data?.rank).toBe(1);
    expect(submit.data?.replayMoves).toBeUndefined();

    const duplicate = await officialSubmitHandler({
      userId: 'u1',
      postId: 't3_p1',
      body: { folds: puzzle.solution },
      store,
    });
    expect(duplicate.ok).toBe(false);
    expect(duplicate.error?.code).toBe('ALREADY_PLAYED');

    // Share result posts as USER replying to sticky comment once
    const shareRes = await shareHandler({
      userId: 'u1',
      postId: 't3_p1',
      store,
      reddit,
    });
    expect(shareRes.ok).toBe(true);
    expect(comments[0]?.runAs).toBe('USER');
    expect(comments[0]?.text).toContain('Fold #1');

    const secondShare = await shareHandler({ userId: 'u1', postId: 't3_p1', store, reddit });
    expect(secondShare.ok).toBe(false);
    expect(secondShare.error?.code).toBe('ALREADY_SHARED');
  });

  it('rejects wrong folds on official and practice routes', async () => {
    await officialStartHandler({ userId: 'u1', postId: 't3_p1', store });
    const badOfficial = await officialSubmitHandler({
      userId: 'u1',
      postId: 't3_p1',
      body: { folds: [] },
      store,
    });
    expect(badOfficial.ok).toBe(false);
    expect(badOfficial.error?.code).toBe('NOT_SOLVED');

    const badPractice = await practiceSubmitHandler({
      userId: 'u1',
      postId: 't3_p1',
      body: { folds: [] },
      store,
    });
    expect(badPractice.ok).toBe(false);
    expect(badPractice.error?.code).toBe('NOT_SOLVED');
  });

  it('credits started puzzle when crossing midnight UTC', async () => {
    nowMs = Date.parse('2026-12-01T23:59:50.000Z');
    await officialStartHandler({ userId: 'u1', username: 'alice', postId: 't3_p1', store });

    nowMs = Date.parse('2026-12-02T00:00:20.000Z');
    const puzzle = generateDailyPuzzle(1);
    const submit = await officialSubmitHandler({
      userId: 'u1',
      username: 'alice',
      postId: 't3_p1',
      body: { folds: puzzle.solution },
      store,
    });
    expect(submit.ok).toBe(true);
    expect(submit.data?.result.puzzleNumber).toBe(1);
    expect(submit.data?.streak.current).toBe(1);
  });

  it('returns solution only on giveUp and keeps streak untouched', async () => {
    await officialStartHandler({ userId: 'u1', username: 'alice', postId: 't3_p1', store });
    const dnf = await officialSubmitHandler({
      userId: 'u1',
      username: 'alice',
      postId: 't3_p1',
      body: { folds: [], giveUp: true },
      store,
    });
    expect(dnf.ok).toBe(true);
    expect(dnf.data?.result.gaveUp).toBe(true);
    expect(dnf.data?.result.stars).toBe(0);
    expect(dnf.data?.streak.current).toBe(0);
    expect(dnf.data?.replayMoves).toEqual(generateDailyPuzzle(1).solution);
  });

  it('toggles flair opt-in and deletes all user data on delete-my-data', async () => {
    const puzzle = generateDailyPuzzle(1);
    await officialStartHandler({ userId: 'u1', username: 'alice', postId: 't3_p1', subredditName: 'fold_test', store, reddit });
    await officialSubmitHandler({ userId: 'u1', username: 'alice', postId: 't3_p1', subredditName: 'fold_test', body: { folds: puzzle.solution }, store, reddit });

    const onRes = await settingsHandler({
      userId: 'u1',
      username: 'alice',
      subredditName: 'fold_test',
      body: { flairOptIn: true, sound: true },
      store,
      reddit,
    });
    expect(onRes.ok).toBe(true);
    expect(flairText).toBe('Fold · Crease · 🔥1');

    const statsBefore = await statsHandler({ userId: 'u1', store });
    expect(statsBefore.ok).toBe(true);

    const lbBefore = await leaderboardHandler({ postId: 't3_p1', query: { board: 'today' }, store });
    expect(lbBefore.data?.entries).toHaveLength(1);

    const offRes = await settingsHandler({
      userId: 'u1',
      username: 'alice',
      subredditName: 'fold_test',
      body: { flairOptIn: false },
      store,
      reddit,
    });
    expect(offRes.ok).toBe(true);
    expect(flairText).toBeNull();

    const del = await deleteDataHandler({
      userId: 'u1',
      subredditName: 'fold_test',
      store,
      reddit,
    });
    expect(del.ok).toBe(true);

    const lbAfter = await leaderboardHandler({ postId: 't3_p1', query: { board: 'today' }, store });
    expect(lbAfter.data?.entries).toHaveLength(0);
    expect(await store.getUser('u1')).toBeNull();
  });

  it('makes daily post cron idempotent and distinguishes sticky comment', async () => {
    const first = await createDailyPost({
      subredditName: 'fold_test',
      store,
      reddit: internalReddit,
    });
    const second = await createDailyPost({
      subredditName: 'fold_test',
      store,
      reddit: internalReddit,
    });
    expect(first.created).toBe(true);
    expect(second.created).toBe(false);
    expect(second.postId).toBe(first.postId);
    expect(postsCreated).toBe(1);
    expect(stickyDistinguished).toBe(true);

    const archive = await createArchivePost({
      subredditName: 'fold_test',
      store,
      reddit: internalReddit,
    });
    expect(archive.puzzleNumber).toBe(400);
  });

  it('generates unlimited 3x3 to 5x5 puzzles and updates leaderboards continuously', async () => {
    // Verify 3x3 -> 4x3 -> 4x4 -> 5x4 -> 5x5 -> 3x3 progression and no leaked solutions
    const expectedSizes = [
      [3, 3],
      [4, 3],
      [4, 4],
      [5, 4],
      [5, 5],
      [3, 3],
    ];
    for (let lvl = 1; lvl <= expectedSizes.length; lvl += 1) {
      const next = await unlimitedNextHandler({
        userId: 'u_alice',
        username: 'alice',
        query: { level: String(lvl) },
        store,
      });
      expect(next.ok).toBe(true);
      expect([next.data?.puzzle.W, next.data?.puzzle.H]).toEqual(expectedSizes[lvl - 1]);
      expect(next.data?.puzzle).not.toHaveProperty('solution');
    }

    // Bob completes level 1 once (3 stars)
    nowMs += 2_000;
    const u1 = generateUnlimitedPuzzle(1);
    const bob1 = await unlimitedSubmitHandler({
      userId: 'u_bob',
      username: 'bob',
      body: { level: 1, folds: u1.solution },
      store,
      reddit,
    });
    expect(bob1.ok).toBe(true);
    expect(bob1.data?.totalStars).toBe(3);
    expect(bob1.data?.rank).toBe(1);

    // Alice solves level 1 (3 stars) + level 2 (3 stars) -> overtakes Bob (6 stars vs 3 stars)
    const alice1 = await unlimitedSubmitHandler({
      userId: 'u_alice',
      username: 'alice',
      body: { level: 1, folds: u1.solution },
      store,
      reddit,
    });
    expect(alice1.ok).toBe(true);
    expect(alice1.data?.totalStars).toBe(3);
    expect(alice1.data?.nextLevel).toBe(2);

    const u2 = generateUnlimitedPuzzle(2);
    nowMs += 3_000;
    const alice2 = await unlimitedSubmitHandler({
      userId: 'u_alice',
      username: 'alice',
      body: { level: 2, folds: u2.solution },
      store,
      reddit,
    });
    expect(alice2.ok).toBe(true);
    expect(alice2.data?.totalStars).toBe(6);
    expect(alice2.data?.unlimitedSolved).toBe(2);
    expect(alice2.data?.nextLevel).toBe(3);
    expect(alice2.data?.rank).toBe(1);
    expect(alice2.data?.totalPlayers).toBe(2);

    // Duplicate farming of level 1 does not add extra stars
    const aliceRepeat = await unlimitedSubmitHandler({
      userId: 'u_alice',
      username: 'alice',
      body: { level: 1, folds: u1.solution },
      store,
      reddit,
    });
    expect(aliceRepeat.ok).toBe(true);
    expect(aliceRepeat.data?.alreadyScored).toBe(true);
    expect(aliceRepeat.data?.totalStars).toBe(6);

    // Skipping ahead beyond unlimitedSolved + 1 is rejected
    const u5 = generateUnlimitedPuzzle(5);
    const skipAttempt = await unlimitedSubmitHandler({
      userId: 'u_alice',
      username: 'alice',
      body: { level: 5, folds: u5.solution },
      store,
      reddit,
    });
    expect(skipAttempt.ok).toBe(false);

    // Both Unlimited (all-time) and This week leaderboards reflect live totals immediately
    const unlimitedLb = await leaderboardHandler({
      query: { board: 'unlimited' },
      store,
    });
    expect(unlimitedLb.ok).toBe(true);
    expect(unlimitedLb.data?.entries).toHaveLength(2);
    expect((unlimitedLb.data?.entries[0] as { username: string; totalStars: number; solvedCount: number })).toMatchObject({
      username: 'alice',
      totalStars: 6,
      solvedCount: 2,
    });
    expect((unlimitedLb.data?.entries[1] as { username: string; totalStars: number })).toMatchObject({
      username: 'bob',
      totalStars: 3,
    });

    const weekLb = await leaderboardHandler({
      query: { board: 'week' },
      store,
    });
    expect(weekLb.ok).toBe(true);
    expect((weekLb.data?.entries[0] as { username: string; totalStars: number })).toMatchObject({
      username: 'alice',
      totalStars: 6,
    });

    // Leaderboard also exposes puzzleNumber and practice entries cleanly
    const practiceRes = await practiceSubmitHandler({
      userId: 'u_carol',
      username: 'carol',
      postId: 't3_p1',
      body: { folds: generateDailyPuzzle(1).solution },
      store,
      reddit,
    });
    expect(practiceRes.ok).toBe(true);
    expect(practiceRes.data?.rank).toBe(1);
    expect(practiceRes.data?.totalPlayers).toBe(1);

    const practiceLb = await leaderboardHandler({
      postId: 't3_p1',
      query: { board: 'practice' },
      store,
    });
    expect(practiceLb.ok).toBe(true);
    expect(practiceLb.data?.puzzleNumber).toBe(1);
    expect((practiceLb.data?.entries[0] as { username: string }).username).toBe('carol');

    // Official submit succeeds for today's non-archive puzzle even if official/start was missed,
    // and verified username persists across requests without username header.
    const day1 = generateDailyPuzzle(1);
    await initHandler({
      userId: 'u_friend',
      username: 'friend_user',
      postData: { puzzleNumber: 1, isArchive: false },
      postId: 't3_p1',
      store,
      reddit: { ...reddit, getCurrentUsername: () => Promise.resolve(undefined) },
    });
    const noStartSubmit = await officialSubmitHandler({
      userId: 'u_friend',
      postData: { puzzleNumber: 1, isArchive: false },
      postId: 't3_p1',
      body: { folds: day1.solution },
      store,
      reddit: { ...reddit, getCurrentUsername: () => Promise.resolve(undefined) },
    });
    expect(noStartSubmit.ok).toBe(true);

    const todayAll = await leaderboardHandler({
      postId: 't3_p1',
      query: { board: 'today' },
      store,
    });
    expect(
      (todayAll.data?.entries as { username: string }[]).map((e) => e.username),
    ).toContain('friend_user');

    // Procedural daily puzzle works past day 400 with no bundle cap
    const day405 = generateDailyPuzzle(405);
    expect(day405.n).toBe(405);
    expect(day405.W).toBeGreaterThanOrEqual(3);
    expect(day405.W).toBeLessThanOrEqual(5);
  });

  it('never leaks puzzle solutions into built client JS bundles', () => {
    const clientDir = join(process.cwd(), 'dist', 'client');
    if (!existsSync(clientDir)) return;
    const files = readdirSync(clientDir).filter((f) => f.endsWith('.js'));
    for (const file of files) {
      const content = readFileSync(join(clientDir, file), 'utf8');
      expect(content.toLowerCase()).not.toContain('solution');
    }
  });
});
