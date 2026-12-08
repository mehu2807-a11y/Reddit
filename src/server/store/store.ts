import type {
  CommunityStats,
  Fold,
  FoldResultSummary,
  LeaderboardBoard,
  LeaderboardEntry,
  UserSettings,
} from '../../shared/types';

export interface StoredUser {
  readonly username: string;
  readonly played: number;
  readonly finished: number;
  readonly perfects: number;
  readonly totalStars: number;
  readonly unlimitedSolved: number;
  readonly totalElapsedMs: number;
  readonly weekKey: string | null;
  readonly weekStars: number;
  readonly weekSeconds: number;
  readonly curStreak: number;
  readonly maxStreak: number;
  readonly freezes: number;
  readonly lastOfficialN: number | null;
  readonly sound: boolean;
  readonly reducedMotion: boolean;
  readonly flairOptIn: boolean;
  readonly highContrast: boolean;
  readonly tutorialSeen: boolean;
  readonly lastFreezeUsedN: number | null;
  readonly personalDist: Readonly<Record<string, number>>;
}

export interface StoredInProgress {
  readonly folds: readonly Fold[];
  readonly startedAt: number;
}

export interface FoldStore {
  now(): number;
  getDayPost(n: number): Promise<string | null>;
  setDayPost(n: number, postId: string): Promise<void>;
  getDaySticky(n: number): Promise<string | null>;
  setDaySticky(n: number, commentId: string): Promise<void>;
  getPostPuzzle(postId: string): Promise<number | null>;
  setPostPuzzle(postId: string, n: number): Promise<void>;
  getStartTime(n: number, uid: string): Promise<number | null>;
  setStartTime(n: number, uid: string, timeMs: number): Promise<void>;
  getUnlimitedStartTime(level: number, uid: string): Promise<number | null>;
  setUnlimitedStartTime(level: number, uid: string, timeMs: number): Promise<void>;
  getInProgress(n: number, uid: string): Promise<StoredInProgress | null>;
  setInProgress(n: number, uid: string, state: StoredInProgress): Promise<void>;
  deleteInProgress(n: number, uid: string): Promise<void>;
  getResult(n: number, uid: string): Promise<FoldResultSummary | null>;
  setResult(n: number, uid: string, result: FoldResultSummary): Promise<void>;
  hasShared(n: number, uid: string): Promise<string | null>;
  markShared(n: number, uid: string, permalink: string): Promise<void>;
  checkRateLimit(uid: string, maxPerSecond: number): Promise<boolean>;
  addToLeaderboard(n: number, uid: string, composite: number): Promise<void>;
  addToUnlimitedLeaderboard(uid: string, composite: number): Promise<void>;
  addToPracticeLeaderboard(n: number, uid: string, composite: number): Promise<void>;
  addToArchiveLeaderboard(n: number, uid: string, composite: number): Promise<void>;
  addToWeeklyLeaderboard(week: string, uid: string, composite: number): Promise<void>;
  addToStreakLeaderboard(uid: string, streak: number): Promise<void>;
  getLeaderboard(
    n: number,
    uid: string | null,
    board: LeaderboardBoard,
    limit?: number,
  ): Promise<readonly LeaderboardEntry[]>;
  getRankInBoard(
    n: number,
    uid: string,
    board: LeaderboardBoard,
  ): Promise<{ rank: number; total: number } | null>;
  incrementDistribution(n: number, bucket: string): Promise<void>;
  incrementPlayerCount(n: number): Promise<number>;
  getCommunityStats(n: number): Promise<CommunityStats>;
  getUser(uid: string): Promise<StoredUser | null>;
  setUser(uid: string, data: Partial<StoredUser>): Promise<void>;
  setUsername(uid: string, username: string): Promise<void>;
  deleteUserData(uid: string): Promise<void>;
  getUserSettingsOrDefault(uid: string | null): Promise<UserSettings>;
}
