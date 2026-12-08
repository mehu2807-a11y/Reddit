import { z } from 'zod';
import {
  generateDailyPuzzle,
  generateUnlimitedPuzzle,
  loadClientTutorials,
  toClientPuzzle,
} from '../puzzles/generator';
import {
  dateISOForPuzzle,
  isoWeekForDate,
  puzzleNumberForDate,
} from '../../shared/date';
import { createPaper, replayFolds, validateSolution } from '../../shared/engine';
import {
  foldDistributionBucket,
  foldOfficialComposite,
  foldPracticeComposite,
  foldRankInfo,
  foldStars,
  formatFoldFlair,
  starGlyphs,
  unlimitedComposite,
  weeklyComposite,
} from '../../shared/scoring';
import { buildFoldShare } from '../../shared/share';
import { advanceStreak } from '../../shared/streaks';
import type {
  Fold,
  FoldInitData,
  FoldPuzzle,
  FoldResultSummary,
  LeaderboardBoard,
  UnlimitedPuzzlePayload,
  UnlimitedSubmitPayload,
  UserSettings,
} from '../../shared/types';
import type { FoldStore, StoredUser } from '../store/store';

export interface RedditApiAdapter {
  submitComment(opts: {
    id: string;
    text: string;
    runAs?: 'USER' | 'APP';
  }): Promise<{ id: string; permalink?: string } | undefined>;
  submitCustomPost(opts: {
    subredditName: string;
    title: string;
    entry: string;
    postData?: Record<string, string | number | boolean>;
  }): Promise<{ id: string } | undefined>;
  setUserFlair?(opts: {
    subredditName: string;
    username: string;
    text: string;
    backgroundColor?: string;
    textColor?: 'dark' | 'light';
  }): Promise<void>;
  removeUserFlair?(subredditName: string, username: string): Promise<void>;
  getCurrentUsername?(): Promise<string | undefined>;
}

export interface ApiRequestContext {
  readonly userId?: string;
  readonly username?: string;
  readonly postId?: string;
  readonly subredditName?: string;
  readonly postData?: Record<string, unknown>;
  readonly body?: unknown;
  readonly query?: Record<string, string | undefined>;
  readonly store: FoldStore;
  readonly reddit?: RedditApiAdapter;
}

export interface ApiResponse<T> {
  readonly ok: boolean;
  readonly data?: T;
  readonly error?: { readonly code: string; readonly message: string };
}

function ok<T>(data: T): ApiResponse<T> {
  return { ok: true, data };
}

function err<T = never>(code: string, message: string): ApiResponse<T> {
  return { ok: false, error: { code, message } };
}

const foldSchema = z.discriminatedUnion('axis', [
  z.object({
    axis: z.literal('V'),
    k: z.number().int(),
    side: z.enum(['L', 'R']),
    mode: z.enum(['over', 'under']),
  }),
  z.object({
    axis: z.literal('H'),
    k: z.number().int(),
    side: z.enum(['T', 'B']),
    mode: z.enum(['over', 'under']),
  }),
]);

const submitSchema = z.object({
  folds: z.array(foldSchema).max(64),
  giveUp: z.boolean().optional(),
  totalFoldsIncludingUndone: z.number().int().min(0).max(500).optional(),
});

const progressSchema = z.object({
  folds: z.array(foldSchema).max(64),
});

const practiceSchema = z.object({
  folds: z.array(foldSchema).max(64),
});

const unlimitedSubmitSchema = z.object({
  level: z.number().int().min(1).max(1_000_000),
  folds: z.array(foldSchema).max(64),
});

const shareSchema = z.object({
  note: z.string().max(120).optional(),
});

const settingsSchema = z.object({
  sound: z.boolean().optional(),
  reducedMotion: z.boolean().optional(),
  flairOptIn: z.boolean().optional(),
  highContrast: z.boolean().optional(),
  tutorialSeen: z.boolean().optional(),
});

const leaderboardSchema = z.object({
  board: z.enum(['today', 'unlimited', 'practice', 'week', 'streak']).default('today'),
  n: z.string().optional(),
});

function loadPuzzle(n: number): FoldPuzzle {
  return generateDailyPuzzle(n);
}

function resolvePostPuzzleNumber(context: ApiRequestContext): { n: number | null; isArchive: boolean } {
  const rawPostData = context.postData;
  const isArchive = Boolean(rawPostData && rawPostData.isArchive === true);
  if (rawPostData && 'puzzleNumber' in rawPostData) {
    const parsed = Number(rawPostData.puzzleNumber);
    if (Number.isInteger(parsed) && parsed >= 1) {
      return { n: parsed, isArchive };
    }
  }
  return { n: null, isArchive };
}

async function resolvePuzzleContext(
  context: ApiRequestContext,
): Promise<{ n: number | null; isArchive: boolean }> {
  const fromPostData = resolvePostPuzzleNumber(context);
  if (fromPostData.n !== null) return fromPostData;
  if (!context.postId) return { n: null, isArchive: false };
  const stored = await context.store.getPostPuzzle(context.postId);
  return {
    n: stored !== null && stored >= 1 ? stored : null,
    isArchive: fromPostData.isArchive,
  };
}

async function resolveUsername(
  context: ApiRequestContext,
): Promise<{ username: string; isVerified: boolean }> {
  if (context.username && context.username.length > 0) {
    return { username: context.username, isVerified: true };
  }
  if (context.reddit?.getCurrentUsername) {
    try {
      const fetched = await context.reddit.getCurrentUsername();
      if (fetched && fetched.length > 0) {
        return { username: fetched, isVerified: true };
      }
    } catch {
      // Non-fatal fallback
    }
  }
  return { username: context.userId ?? 'player', isVerified: false };
}

async function ensureUser(
  store: FoldStore,
  userId: string,
  username?: string,
  isVerified = true,
): Promise<StoredUser> {
  let user = await store.getUser(userId);
  if (!user) {
    user = {
      username: username ?? '',
      played: 0,
      finished: 0,
      perfects: 0,
      totalStars: 0,
      unlimitedSolved: 0,
      totalElapsedMs: 0,
      weekKey: null,
      weekStars: 0,
      weekSeconds: 0,
      curStreak: 0,
      maxStreak: 0,
      freezes: 0,
      lastOfficialN: null,
      sound: false,
      reducedMotion: false,
      flairOptIn: false,
      highContrast: false,
      tutorialSeen: false,
      lastFreezeUsedN: null,
      personalDist: {},
    };
    await store.setUser(userId, user);
  }
  const hasRealStoredName =
    Boolean(user.username) && user.username !== userId && user.username !== 'player';
  const effectiveName = isVerified || !hasRealStoredName ? username : user.username;
  if (effectiveName && effectiveName.length > 0) {
    await store.setUsername(userId, effectiveName);
    if (user.username !== effectiveName) {
      await store.setUser(userId, { username: effectiveName });
      user = { ...user, username: effectiveName };
    }
  }
  return user;
}

async function syncUserFlair(
  context: ApiRequestContext,
  user: StoredUser,
): Promise<void> {
  if (!context.reddit || !context.subredditName || !user.username) return;
  try {
    if (user.flairOptIn && context.reddit.setUserFlair) {
      const rank = foldRankInfo(user.totalStars);
      await context.reddit.setUserFlair({
        subredditName: context.subredditName,
        username: user.username,
        text: formatFoldFlair(rank.name, user.curStreak),
        backgroundColor: '#D9562F',
        textColor: 'light',
      });
    } else if (!user.flairOptIn && context.reddit.removeUserFlair) {
      await context.reddit.removeUserFlair(context.subredditName, user.username);
    }
  } catch {
    // Flair is optional and unsupported in local harness
  }
}

export async function initHandler(context: ApiRequestContext): Promise<ApiResponse<FoldInitData>> {
  try {
    const { n, isArchive } = await resolvePuzzleContext(context);
    if (n === null) return err('BAD_INPUT', 'Puzzle not found for this post');

    const puzzle = loadPuzzle(n);
    const todayN = Math.max(1, puzzleNumberForDate(new Date(context.store.now())));
    const isToday = !isArchive && n === todayN;
    const community = await context.store.getCommunityStats(n);
    const tutorials = loadClientTutorials();

    const defaultSettings: UserSettings = {
      sound: false,
      reducedMotion: false,
      flairOptIn: false,
      highContrast: false,
      tutorialSeen: false,
    };

    if (!context.userId) {
      return ok({
        puzzleNumber: n,
        dateISO: dateISOForPuzzle(n),
        isToday,
        isArchive: !isToday,
        subredditName: context.subredditName,
        puzzle: toClientPuzzle(puzzle),
        par: puzzle.par,
        tutorials,
        user: {
          loggedIn: false,
          settings: defaultSettings,
          streak: { current: 0, max: 0, freezes: 0, freezeUsed: false },
        },
        community,
      });
    }

    const identity = await resolveUsername(context);
    const [user, result, inProgress] = await Promise.all([
      ensureUser(context.store, context.userId, identity.username, identity.isVerified),
      context.store.getResult(n, context.userId),
      context.store.getInProgress(n, context.userId),
    ]);
    const rankInfo = foldRankInfo(user.totalStars);
    const freezeUsed = user.lastFreezeUsedN === n;

    return ok({
      puzzleNumber: n,
      dateISO: dateISOForPuzzle(n),
      isToday,
      isArchive: !isToday,
      subredditName: context.subredditName,
      puzzle: toClientPuzzle(puzzle),
      par: puzzle.par,
      tutorials,
      user: {
        loggedIn: true,
        username: user.username || identity.username,
        settings: {
          sound: user.sound,
          reducedMotion: user.reducedMotion,
          flairOptIn: user.flairOptIn,
          highContrast: user.highContrast,
          tutorialSeen: user.tutorialSeen,
        },
        stats: {
          played: user.played,
          finished: user.finished,
          perfects: user.perfects,
          totalStars: user.totalStars,
          unlimitedSolved: user.unlimitedSolved,
          curStreak: user.curStreak,
          maxStreak: user.maxStreak,
          freezes: user.freezes,
          freezeUsed,
          rank: rankInfo.name,
          nextRank: rankInfo.nextRank,
          rankProgress: rankInfo.progress,
          personalDist: user.personalDist,
        },
        streak: {
          current: user.curStreak,
          max: user.maxStreak,
          freezes: user.freezes,
          freezeUsed,
        },
        todayResult: result ?? undefined,
        inProgress: inProgress ? { folds: inProgress.folds.length } : undefined,
      },
      community,
    });
  } catch (error) {
    console.error('Fold init error:', error);
    return err('BAD_INPUT', 'Failed to initialize game');
  }
}

export async function officialStartHandler(
  context: ApiRequestContext,
): Promise<ApiResponse<{ startTime: number; folds: readonly Fold[] }>> {
  try {
    if (!context.userId) return err('NOT_LOGGED_IN', 'Must be logged in');
    const { n, isArchive } = await resolvePuzzleContext(context);
    if (n === null) return err('BAD_INPUT', 'Puzzle not found');
    const todayN = Math.max(1, puzzleNumberForDate(new Date(context.store.now())));
    if (isArchive || n !== todayN) {
      return err('BAD_INPUT', 'Official runs are only available for today’s puzzle');
    }

    const existing = await context.store.getResult(n, context.userId);
    if (existing) return err('ALREADY_PLAYED', 'Already played today');

    const existingStart = await context.store.getStartTime(n, context.userId);
    const existingProgress = await context.store.getInProgress(n, context.userId);
    if (existingStart !== null) {
      return ok({ startTime: existingStart, folds: existingProgress?.folds ?? [] });
    }

    const startTime = context.store.now();
    const identity = await resolveUsername(context);
    await Promise.all([
      context.store.setStartTime(n, context.userId, startTime),
      context.store.setInProgress(n, context.userId, { folds: [], startedAt: startTime }),
      ensureUser(context.store, context.userId, identity.username, identity.isVerified),
    ]);

    return ok({ startTime, folds: [] });
  } catch (error) {
    console.error('Fold officialStart error:', error);
    return err('BAD_INPUT', 'Failed to start run');
  }
}

export async function officialProgressHandler(
  context: ApiRequestContext,
): Promise<ApiResponse<{ saved: number; folds: readonly Fold[] }>> {
  try {
    if (!context.userId) return err('NOT_LOGGED_IN', 'Must be logged in');
    if (!(await context.store.checkRateLimit(`${context.userId}:progress`, 30))) {
      return err('RATE_LIMITED', 'Too many moves. Slow down a moment.');
    }
    const { n } = await resolvePuzzleContext(context);
    if (n === null) return err('BAD_INPUT', 'Puzzle not found');

    const existingResult = await context.store.getResult(n, context.userId);
    if (existingResult) return err('ALREADY_PLAYED', 'Already played today');

    const parsed = progressSchema.safeParse(context.body);
    if (!parsed.success) return err('BAD_INPUT', 'Invalid fold list');

    const startTime = await context.store.getStartTime(n, context.userId);
    if (startTime === null) return err('BAD_INPUT', 'No run in progress');

    const puzzle = loadPuzzle(n);
    const initial = createPaper(puzzle.W, puzzle.H, puzzle.front, puzzle.back);
    try {
      replayFolds(initial, parsed.data.folds as Fold[]);
    } catch {
      return err('INVALID_FOLD', 'Move history contains an invalid fold');
    }

    await context.store.setInProgress(n, context.userId, {
      folds: parsed.data.folds as Fold[],
      startedAt: startTime,
    });
    return ok({ saved: parsed.data.folds.length, folds: parsed.data.folds as Fold[] });
  } catch (error) {
    console.error('Fold officialProgress error:', error);
    return err('BAD_INPUT', 'Failed to save progress');
  }
}

export async function officialGetProgressHandler(
  context: ApiRequestContext,
): Promise<ApiResponse<{ folds: readonly Fold[] }>> {
  try {
    if (!context.userId) return err('NOT_LOGGED_IN', 'Must be logged in');
    const { n } = await resolvePuzzleContext(context);
    if (n === null) return err('BAD_INPUT', 'Puzzle not found');
    const prog = await context.store.getInProgress(n, context.userId);
    return ok({ folds: prog?.folds ?? [] });
  } catch (error) {
    console.error('Fold getProgress error:', error);
    return err('BAD_INPUT', 'Failed to load progress');
  }
}

export async function officialSubmitHandler(
  context: ApiRequestContext,
): Promise<
  ApiResponse<{
    result: FoldResultSummary;
    shareText: string;
    rank: number | null;
    totalPlayers: number;
    community: Awaited<ReturnType<FoldStore['getCommunityStats']>>;
    streak: { current: number; max: number; freezes: number; freezeUsed: boolean };
    replayMoves?: readonly Fold[];
  }>
> {
  try {
    if (!context.userId) return err('NOT_LOGGED_IN', 'Must be logged in');
    if (!(await context.store.checkRateLimit(`${context.userId}:submit`, 10))) {
      return err('RATE_LIMITED', 'Too many requests');
    }

    const { n, isArchive } = await resolvePuzzleContext(context);
    if (n === null) return err('BAD_INPUT', 'Puzzle not found');
    if (isArchive) {
      return err('BAD_INPUT', 'Archive posts use practice runs');
    }

    const parsed = submitSchema.safeParse(context.body);
    if (!parsed.success) return err('BAD_INPUT', 'Invalid submission');

    const existing = await context.store.getResult(n, context.userId);
    if (existing) return err('ALREADY_PLAYED', 'Already played today');

    const storedStartTime = await context.store.getStartTime(n, context.userId);
    const todayN = Math.max(1, puzzleNumberForDate(new Date(context.store.now())));
    if (storedStartTime === null && n !== todayN) {
      return err('BAD_INPUT', 'Official runs are only available for today’s puzzle');
    }
    const inProgress =
      storedStartTime === null ? await context.store.getInProgress(n, context.userId) : null;
    const startTime = storedStartTime ?? inProgress?.startedAt ?? context.store.now();

    const gaveUp = parsed.data.giveUp === true;
    const folds = parsed.data.folds as Fold[];
    const puzzle = loadPuzzle(n);
    const initial = createPaper(puzzle.W, puzzle.H, puzzle.front, puzzle.back);

    if (!gaveUp) {
      try {
        validateSolution(initial, puzzle.target, folds);
      } catch {
        return err('NOT_SOLVED', 'Submitted folds do not solve the puzzle');
      }
    }

    const elapsedMs = Math.max(0, context.store.now() - startTime);
    const stars = foldStars(folds.length, puzzle.par, gaveUp);

    const identity = await resolveUsername(context);
    const user = await ensureUser(
      context.store,
      context.userId,
      identity.username,
      identity.isVerified,
    );
    const streakTransition = advanceStreak(
      {
        curStreak: user.curStreak,
        maxStreak: user.maxStreak,
        freezes: user.freezes,
        lastOfficialN: user.lastOfficialN,
      },
      n,
      gaveUp,
    );

    const result: FoldResultSummary = {
      puzzleNumber: n,
      folds: gaveUp ? null : folds.length,
      par: puzzle.par,
      elapsedMs,
      gaveUp,
      stars,
      starString: starGlyphs(stars),
      totalFoldsIncludingUndone: parsed.data.totalFoldsIncludingUndone,
      freezeUsed: streakTransition.freezeUsed,
    };

    const bucket = foldDistributionBucket(folds.length, puzzle.par, gaveUp);
    const nextDist = {
      ...user.personalDist,
      [bucket]: (user.personalDist[bucket] ?? 0) + 1,
    };
    const nextTotalStars = user.totalStars + stars;
    const nextTotalElapsedMs = user.totalElapsedMs + (gaveUp ? 0 : elapsedMs);
    const week = isoWeekForDate(new Date(context.store.now()));
    const sameWeek = user.weekKey === week;
    const nextWeekStars = (sameWeek ? user.weekStars : 0) + stars;
    const nextWeekSeconds = (sameWeek ? user.weekSeconds : 0) + (gaveUp ? 0 : Math.floor(elapsedMs / 1000));
    const nextRank = foldRankInfo(nextTotalStars);
    const oldRank = foldRankInfo(user.totalStars);

    const updatedUser: StoredUser = {
      ...user,
      played: user.played + 1,
      finished: gaveUp ? user.finished : user.finished + 1,
      perfects: stars === 3 ? user.perfects + 1 : user.perfects,
      totalStars: nextTotalStars,
      totalElapsedMs: nextTotalElapsedMs,
      weekKey: week,
      weekStars: nextWeekStars,
      weekSeconds: nextWeekSeconds,
      curStreak: streakTransition.curStreak,
      maxStreak: streakTransition.maxStreak,
      freezes: streakTransition.freezes,
      lastOfficialN: streakTransition.lastOfficialN,
      lastFreezeUsedN: streakTransition.freezeUsed ? n : user.lastFreezeUsedN,
      personalDist: nextDist,
    };

    await Promise.all([
      context.store.setResult(n, context.userId, result),
      context.store.deleteInProgress(n, context.userId),
      context.store.setUser(context.userId, updatedUser),
      context.store.incrementDistribution(n, bucket),
      context.store.incrementPlayerCount(n),
    ]);

    if (!gaveUp) {
      const composite = foldOfficialComposite(folds.length, elapsedMs);
      await Promise.all([
        context.store.addToLeaderboard(n, context.userId, composite),
        context.store.addToUnlimitedLeaderboard(
          context.userId,
          unlimitedComposite(nextTotalStars, Math.floor(nextTotalElapsedMs / 1000)),
        ),
        context.store.addToWeeklyLeaderboard(
          week,
          context.userId,
          weeklyComposite(nextWeekStars, nextWeekSeconds),
        ),
        context.store.addToStreakLeaderboard(context.userId, updatedUser.curStreak),
      ]);
    }

    if (
      updatedUser.flairOptIn &&
      (nextRank.name !== oldRank.name || updatedUser.curStreak !== user.curStreak)
    ) {
      await syncUserFlair(context, updatedUser);
    }

    const [rankInfo, community] = await Promise.all([
      gaveUp ? Promise.resolve(null) : context.store.getRankInBoard(n, context.userId, 'today'),
      context.store.getCommunityStats(n),
    ]);

    return ok({
      result,
      shareText: buildFoldShare({
        puzzleNumber: n,
        par: puzzle.par,
        folds: result.folds,
        streak: updatedUser.curStreak,
        gaveUp,
      }),
      rank: rankInfo?.rank ?? null,
      totalPlayers: rankInfo?.total ?? community.playersToday,
      community,
      streak: {
        current: updatedUser.curStreak,
        max: updatedUser.maxStreak,
        freezes: updatedUser.freezes,
        freezeUsed: streakTransition.freezeUsed,
      },
      replayMoves: gaveUp ? puzzle.solution : undefined,
    });
  } catch (error) {
    console.error('Fold officialSubmit error:', error);
    return err('BAD_INPUT', 'Failed to submit run');
  }
}

export async function practiceSubmitHandler(
  context: ApiRequestContext,
): Promise<
  ApiResponse<{
    result: { folds: number; par: number; stars: 0 | 1 | 2 | 3; starString: string };
    rank: number;
    totalPlayers: number;
  }>
> {
  try {
    if (!context.userId) return err('NOT_LOGGED_IN', 'Must be logged in');
    if (!(await context.store.checkRateLimit(`${context.userId}:submit`, 10))) {
      return err('RATE_LIMITED', 'Too many requests');
    }

    const { n, isArchive } = await resolvePuzzleContext(context);
    if (n === null) return err('BAD_INPUT', 'Puzzle not found');

    const parsed = practiceSchema.safeParse(context.body);
    if (!parsed.success) return err('BAD_INPUT', 'Invalid folds');

    const puzzle = loadPuzzle(n);
    const initial = createPaper(puzzle.W, puzzle.H, puzzle.front, puzzle.back);
    const folds = parsed.data.folds as Fold[];

    try {
      validateSolution(initial, puzzle.target, folds);
    } catch {
      return err('NOT_SOLVED', 'Submitted folds do not solve the puzzle');
    }

    const identity = await resolveUsername(context);
    await ensureUser(context.store, context.userId, identity.username, identity.isVerified);

    const foldCount = folds.length;
    const stars = foldStars(foldCount, puzzle.par);
    const composite = foldPracticeComposite(foldCount, 0);
    await context.store.addToPracticeLeaderboard(n, context.userId, composite);
    if (isArchive) {
      await context.store.addToArchiveLeaderboard(n, context.userId, composite);
    }
    const [entries, lbRank] = await Promise.all([
      context.store.getLeaderboard(n, context.userId, 'practice'),
      context.store.getRankInBoard(n, context.userId, 'practice'),
    ]);
    const rank = lbRank?.rank ?? entries.find((entry) => entry.uid === context.userId)?.rank ?? 0;
    const totalPlayers = lbRank?.total ?? entries.length;

    return ok({
      result: { folds: foldCount, par: puzzle.par, stars, starString: starGlyphs(stars) },
      rank,
      totalPlayers,
    });
  } catch (error) {
    console.error('Fold practiceSubmit error:', error);
    return err('BAD_INPUT', 'Failed to submit practice run');
  }
}

export async function unlimitedNextHandler(
  context: ApiRequestContext,
): Promise<ApiResponse<UnlimitedPuzzlePayload>> {
  try {
    let user: StoredUser | null = null;
    if (context.userId) {
      const identity = await resolveUsername(context);
      user = await ensureUser(
        context.store,
        context.userId,
        identity.username,
        identity.isVerified,
      );
    }

    const rawLevel = context.query?.level;
    let level = user ? user.unlimitedSolved + 1 : 1;
    if (rawLevel !== undefined) {
      const parsedLevel = parseInt(rawLevel, 10);
      if (!Number.isInteger(parsedLevel) || parsedLevel < 1 || parsedLevel > 1_000_000) {
        return err('BAD_INPUT', 'Invalid puzzle level');
      }
      level = parsedLevel;
    }

    if (context.userId) {
      const existingStart = await context.store.getUnlimitedStartTime(level, context.userId);
      if (existingStart === null) {
        await context.store.setUnlimitedStartTime(level, context.userId, context.store.now());
      }
    }

    const puzzle = generateUnlimitedPuzzle(level);
    return ok({
      level,
      sizeLabel: `${puzzle.W}×${puzzle.H}`,
      puzzle: toClientPuzzle(puzzle),
      par: puzzle.par,
      unlimitedSolved: user?.unlimitedSolved ?? 0,
      totalStars: user?.totalStars ?? 0,
    });
  } catch (error) {
    console.error('Fold unlimitedNext error:', error);
    return err('BAD_INPUT', 'Failed to generate puzzle');
  }
}

export async function unlimitedSubmitHandler(
  context: ApiRequestContext,
): Promise<ApiResponse<UnlimitedSubmitPayload>> {
  try {
    if (!context.userId) return err('NOT_LOGGED_IN', 'Must be logged in');
    if (!(await context.store.checkRateLimit(`${context.userId}:submit`, 10))) {
      return err('RATE_LIMITED', 'Too many requests');
    }

    const parsed = unlimitedSubmitSchema.safeParse(context.body);
    if (!parsed.success) return err('BAD_INPUT', 'Invalid unlimited submission');

    const { level } = parsed.data;
    const folds = parsed.data.folds as Fold[];
    const puzzle = generateUnlimitedPuzzle(level);
    const initial = createPaper(puzzle.W, puzzle.H, puzzle.front, puzzle.back);

    try {
      validateSolution(initial, puzzle.target, folds);
    } catch {
      return err('NOT_SOLVED', 'Submitted folds do not solve the puzzle');
    }

    const identity = await resolveUsername(context);
    const user = await ensureUser(
      context.store,
      context.userId,
      identity.username,
      identity.isVerified,
    );
    if (level > user.unlimitedSolved + 1) {
      return err('BAD_INPUT', `Solve level ${user.unlimitedSolved + 1} next`);
    }

    const alreadyScored = level <= user.unlimitedSolved;
    const now = context.store.now();
    const startTime = await context.store.getUnlimitedStartTime(level, context.userId);
    const elapsedMs = startTime !== null ? Math.max(0, Math.min(now - startTime, 3_600_000)) : 0;
    const stars = foldStars(folds.length, puzzle.par);

    let updatedUser = user;
    if (!alreadyScored) {
      const bucket = foldDistributionBucket(folds.length, puzzle.par);
      const nextDist = {
        ...user.personalDist,
        [bucket]: (user.personalDist[bucket] ?? 0) + 1,
      };
      const week = isoWeekForDate(new Date(now));
      const sameWeek = user.weekKey === week;
      const nextWeekStars = (sameWeek ? user.weekStars : 0) + stars;
      const nextWeekSeconds = (sameWeek ? user.weekSeconds : 0) + Math.floor(elapsedMs / 1000);
      const nextTotalStars = user.totalStars + stars;
      const nextTotalElapsedMs = user.totalElapsedMs + elapsedMs;
      const oldRank = foldRankInfo(user.totalStars);
      const newRank = foldRankInfo(nextTotalStars);

      updatedUser = {
        ...user,
        played: user.played + 1,
        finished: user.finished + 1,
        perfects: stars === 3 ? user.perfects + 1 : user.perfects,
        unlimitedSolved: level,
        totalStars: nextTotalStars,
        totalElapsedMs: nextTotalElapsedMs,
        weekKey: week,
        weekStars: nextWeekStars,
        weekSeconds: nextWeekSeconds,
        personalDist: nextDist,
      };

      await Promise.all([
        context.store.setUser(context.userId, updatedUser),
        context.store.addToUnlimitedLeaderboard(
          context.userId,
          unlimitedComposite(nextTotalStars, Math.floor(nextTotalElapsedMs / 1000)),
        ),
        context.store.addToWeeklyLeaderboard(
          week,
          context.userId,
          weeklyComposite(nextWeekStars, nextWeekSeconds),
        ),
      ]);

      if (updatedUser.flairOptIn && newRank.name !== oldRank.name) {
        await syncUserFlair(context, updatedUser);
      }
    }

    const lbRank = await context.store.getRankInBoard(1, context.userId, 'unlimited');
    const rankInfo = foldRankInfo(updatedUser.totalStars);

    return ok({
      result: {
        puzzleNumber: level,
        folds: folds.length,
        par: puzzle.par,
        elapsedMs,
        gaveUp: false,
        stars,
        starString: starGlyphs(stars),
        sizeLabel: `${puzzle.W}×${puzzle.H}`,
      },
      level,
      nextLevel: updatedUser.unlimitedSolved + 1,
      alreadyScored,
      rank: lbRank?.rank ?? null,
      totalPlayers: lbRank?.total ?? 0,
      totalStars: updatedUser.totalStars,
      unlimitedSolved: updatedUser.unlimitedSolved,
      rankInfo: {
        name: rankInfo.name,
        nextRank: rankInfo.nextRank,
        progress: rankInfo.progress,
      },
    });
  } catch (error) {
    console.error('Fold unlimitedSubmit error:', error);
    return err('BAD_INPUT', 'Failed to submit unlimited puzzle');
  }
}

export async function leaderboardHandler(
  context: ApiRequestContext,
): Promise<ApiResponse<{ board: LeaderboardBoard; puzzleNumber: number; entries: readonly unknown[] }>> {
  try {
    const parsed = leaderboardSchema.safeParse(context.query ?? {});
    if (!parsed.success) return err('BAD_INPUT', 'Invalid query');

    let n: number | null;
    if (parsed.data.n) {
      const parsedN = parseInt(parsed.data.n, 10);
      n = Number.isInteger(parsedN) && parsedN >= 1 ? parsedN : null;
    } else if (parsed.data.board === 'unlimited' || parsed.data.board === 'week' || parsed.data.board === 'streak') {
      n = (await resolvePuzzleContext(context)).n ?? 1;
    } else {
      n = (await resolvePuzzleContext(context)).n;
    }
    if (n === null) return err('BAD_INPUT', 'Puzzle not found');

    const entries = await context.store.getLeaderboard(
      n,
      context.userId ?? null,
      parsed.data.board,
    );
    return ok({ board: parsed.data.board, puzzleNumber: n, entries });
  } catch (error) {
    console.error('Fold leaderboard error:', error);
    return err('BAD_INPUT', 'Failed to get leaderboard');
  }
}

export async function statsHandler(context: ApiRequestContext): Promise<ApiResponse<unknown>> {
  try {
    if (!context.userId) return err('NOT_LOGGED_IN', 'Must be logged in');
    const identity = await resolveUsername(context);
    const user = await ensureUser(
      context.store,
      context.userId,
      identity.username,
      identity.isVerified,
    );
    const rank = foldRankInfo(user.totalStars);
    return ok({
      username: user.username || identity.username,
      played: user.played,
      finished: user.finished,
      perfects: user.perfects,
      curStreak: user.curStreak,
      maxStreak: user.maxStreak,
      totalStars: user.totalStars,
      unlimitedSolved: user.unlimitedSolved,
      freezes: user.freezes,
      rank: rank.name,
      nextRank: rank.nextRank,
      nextStars: rank.nextStars,
      rankProgress: rank.progress,
      personalDist: user.personalDist,
    });
  } catch (error) {
    console.error('Fold stats error:', error);
    return err('BAD_INPUT', 'Failed to get stats');
  }
}

export async function settingsHandler(
  context: ApiRequestContext,
): Promise<ApiResponse<{ updated: true; settings: UserSettings }>> {
  try {
    if (!context.userId) return err('NOT_LOGGED_IN', 'Must be logged in');
    const parsed = settingsSchema.safeParse(context.body);
    if (!parsed.success) return err('BAD_INPUT', 'Invalid settings');

    const identity = await resolveUsername(context);
    const existing = await ensureUser(
      context.store,
      context.userId,
      identity.username,
      identity.isVerified,
    );
    await context.store.setUser(context.userId, parsed.data);
    const updatedUser: StoredUser = {
      ...existing,
      ...parsed.data,
    };

    if (
      parsed.data.flairOptIn !== undefined &&
      parsed.data.flairOptIn !== existing.flairOptIn
    ) {
      await syncUserFlair(context, updatedUser);
    }

    return ok({
      updated: true,
      settings: {
        sound: updatedUser.sound,
        reducedMotion: updatedUser.reducedMotion,
        flairOptIn: updatedUser.flairOptIn,
        highContrast: updatedUser.highContrast,
        tutorialSeen: updatedUser.tutorialSeen,
      },
    });
  } catch (error) {
    console.error('Fold settings error:', error);
    return err('BAD_INPUT', 'Failed to update settings');
  }
}

export async function shareHandler(
  context: ApiRequestContext,
): Promise<ApiResponse<{ text: string; permalink: string }>> {
  try {
    if (!context.userId) return err('NOT_LOGGED_IN', 'Must be logged in');
    if (!context.postId) return err('BAD_INPUT', 'Missing postId');
    const { n } = await resolvePuzzleContext(context);
    if (n === null) return err('BAD_INPUT', 'Puzzle not found');

    const result = await context.store.getResult(n, context.userId);
    if (!result) return err('BAD_INPUT', 'No result to share');

    const parsedBody = shareSchema.safeParse(context.body ?? {});
    const note = parsedBody.success ? parsedBody.data.note : undefined;

    const user = await context.store.getUser(context.userId);
    const text = buildFoldShare({
      puzzleNumber: n,
      par: result.par,
      folds: result.folds,
      streak: user?.curStreak ?? 0,
      gaveUp: result.gaveUp,
      note,
    });

    const alreadyShared = await context.store.hasShared(n, context.userId);
    if (alreadyShared !== null) {
      return err('ALREADY_SHARED', 'You already shared your result for this puzzle');
    }

    const stickyId = await context.store.getDaySticky(n);
    if (!stickyId) {
      return err('BAD_INPUT', 'No sticky comment available for this post');
    }

    let permalink = '';
    if (context.reddit) {
      const comment = await context.reddit.submitComment({
        id: stickyId,
        text,
        runAs: 'USER',
      });
      permalink = comment?.permalink ?? '';
    }

    await context.store.markShared(n, context.userId, permalink);
    return ok({ text, permalink });
  } catch (error) {
    console.error('Fold share error:', error);
    return err('BAD_INPUT', 'Failed to share result');
  }
}

export async function deleteDataHandler(
  context: ApiRequestContext,
): Promise<ApiResponse<{ deleted: true }>> {
  try {
    if (!context.userId) return err('NOT_LOGGED_IN', 'Must be logged in');
    const user = await context.store.getUser(context.userId);
    if (user?.flairOptIn && user.username && context.subredditName && context.reddit?.removeUserFlair) {
      try {
        await context.reddit.removeUserFlair(context.subredditName, user.username);
      } catch {
        // Non-fatal
      }
    }
    await context.store.deleteUserData(context.userId);
    return ok({ deleted: true });
  } catch (error) {
    console.error('Fold deleteData error:', error);
    return err('BAD_INPUT', 'Failed to delete data');
  }
}
