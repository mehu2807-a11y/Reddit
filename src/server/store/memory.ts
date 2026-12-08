import { isoWeekForDate } from '../../shared/date';
import { COMPOSITE_TIME_SCALE } from '../../shared/scoring';
import type {
  CommunityStats,
  DistributionBucket,
  FoldResultSummary,
  LeaderboardBoard,
  LeaderboardEntry,
  UserSettings,
} from '../../shared/types';
import type { FoldStore, StoredInProgress, StoredUser } from './store';

interface ZSetEntry {
  member: string;
  score: number;
}

const DEFAULT_SETTINGS: UserSettings = {
  sound: false,
  reducedMotion: false,
  flairOptIn: false,
  highContrast: false,
  tutorialSeen: false,
};

export class MemoryFoldStore implements FoldStore {
  private readonly strings = new Map<string, { value: string; expiresAt?: number }>();
  private readonly hashes = new Map<string, Map<string, string>>();
  private readonly zsets = new Map<string, ZSetEntry[]>();
  private readonly userBoards = new Map<string, Set<string>>();
  private readonly rateHits = new Map<string, number[]>();
  private clock: () => number;

  public constructor(clock: () => number = () => Date.now()) {
    this.clock = clock;
  }

  public setClock(clock: () => number): void {
    this.clock = clock;
  }

  public now(): number {
    return this.clock();
  }

  private getString(key: string): string | null {
    const entry = this.strings.get(key);
    if (!entry) return null;
    if (entry.expiresAt !== undefined && entry.expiresAt <= this.clock()) {
      this.strings.delete(key);
      return null;
    }
    return entry.value;
  }

  private setString(key: string, value: string, ttlSeconds?: number): void {
    this.strings.set(key, {
      value,
      expiresAt: ttlSeconds !== undefined ? this.clock() + ttlSeconds * 1000 : undefined,
    });
  }

  private getZSet(key: string): ZSetEntry[] {
    let zset = this.zsets.get(key);
    if (!zset) {
      zset = [];
      this.zsets.set(key, zset);
    }
    return zset;
  }

  private upsertZSet(key: string, member: string, score: number): void {
    const zset = this.getZSet(key);
    const existing = zset.findIndex((item) => item.member === member);
    if (existing >= 0) {
      zset[existing] = { member, score };
    } else {
      zset.push({ member, score });
    }
    zset.sort((a, b) => a.score - b.score || a.member.localeCompare(b.member));
  }

  private trackBoard(uid: string, boardKey: string): void {
    let set = this.userBoards.get(uid);
    if (!set) {
      set = new Set();
      this.userBoards.set(uid, set);
    }
    set.add(boardKey);
  }

  public getDayPost(n: number): Promise<string | null> {
    return Promise.resolve(this.getString(`fold:day:${n}:post`));
  }

  public setDayPost(n: number, postId: string): Promise<void> {
    this.setString(`fold:day:${n}:post`, postId, 120 * 86400);
    return Promise.resolve();
  }

  public getDaySticky(n: number): Promise<string | null> {
    return Promise.resolve(this.getString(`fold:day:${n}:sticky`));
  }

  public setDaySticky(n: number, commentId: string): Promise<void> {
    this.setString(`fold:day:${n}:sticky`, commentId, 120 * 86400);
    return Promise.resolve();
  }

  public getPostPuzzle(postId: string): Promise<number | null> {
    const value = this.getString(`fold:post:${postId}`);
    return Promise.resolve(value === null ? null : parseInt(value, 10));
  }

  public setPostPuzzle(postId: string, n: number): Promise<void> {
    this.setString(`fold:post:${postId}`, String(n), 120 * 86400);
    return Promise.resolve();
  }

  public getStartTime(n: number, uid: string): Promise<number | null> {
    const value = this.getString(`fold:p:${n}:start:${uid}`);
    return Promise.resolve(value === null ? null : parseInt(value, 10));
  }

  public setStartTime(n: number, uid: string, timeMs: number): Promise<void> {
    this.setString(`fold:p:${n}:start:${uid}`, String(timeMs), 120 * 86400);
    return Promise.resolve();
  }

  public getUnlimitedStartTime(level: number, uid: string): Promise<number | null> {
    const value = this.getString(`fold:ul:${level}:start:${uid}`);
    return Promise.resolve(value === null ? null : parseInt(value, 10));
  }

  public setUnlimitedStartTime(level: number, uid: string, timeMs: number): Promise<void> {
    this.setString(`fold:ul:${level}:start:${uid}`, String(timeMs), 120 * 86400);
    return Promise.resolve();
  }

  public getInProgress(n: number, uid: string): Promise<StoredInProgress | null> {
    const value = this.getString(`fold:p:${n}:prog:${uid}`);
    return Promise.resolve(value === null ? null : (JSON.parse(value) as StoredInProgress));
  }

  public setInProgress(n: number, uid: string, state: StoredInProgress): Promise<void> {
    this.setString(`fold:p:${n}:prog:${uid}`, JSON.stringify(state), 120 * 86400);
    return Promise.resolve();
  }

  public deleteInProgress(n: number, uid: string): Promise<void> {
    this.strings.delete(`fold:p:${n}:prog:${uid}`);
    return Promise.resolve();
  }

  public getResult(n: number, uid: string): Promise<FoldResultSummary | null> {
    const value = this.getString(`fold:p:${n}:res:${uid}`);
    return Promise.resolve(value === null ? null : (JSON.parse(value) as FoldResultSummary));
  }

  public setResult(n: number, uid: string, result: FoldResultSummary): Promise<void> {
    this.setString(`fold:p:${n}:res:${uid}`, JSON.stringify(result), 120 * 86400);
    return Promise.resolve();
  }

  public hasShared(n: number, uid: string): Promise<string | null> {
    return Promise.resolve(this.getString(`fold:p:${n}:share:${uid}`));
  }

  public markShared(n: number, uid: string, permalink: string): Promise<void> {
    this.setString(`fold:p:${n}:share:${uid}`, permalink, 120 * 86400);
    return Promise.resolve();
  }

  public checkRateLimit(uid: string, maxPerSecond: number): Promise<boolean> {
    const now = this.clock();
    const hits = (this.rateHits.get(uid) ?? []).filter((ts) => now - ts < 1000);
    if (hits.length >= maxPerSecond) {
      this.rateHits.set(uid, hits);
      return Promise.resolve(false);
    }
    hits.push(now);
    this.rateHits.set(uid, hits);
    return Promise.resolve(true);
  }

  public addToLeaderboard(n: number, uid: string, composite: number): Promise<void> {
    const key = `fold:p:${n}:lb`;
    this.upsertZSet(key, uid, composite);
    this.trackBoard(uid, key);
    return Promise.resolve();
  }

  public addToUnlimitedLeaderboard(uid: string, composite: number): Promise<void> {
    const key = 'fold:all:lb';
    this.upsertZSet(key, uid, composite);
    this.trackBoard(uid, key);
    return Promise.resolve();
  }

  public addToPracticeLeaderboard(n: number, uid: string, composite: number): Promise<void> {
    const key = `fold:p:${n}:plb`;
    const zset = this.getZSet(key);
    const existing = zset.find((entry) => entry.member === uid);
    if (!existing || composite < existing.score) {
      this.upsertZSet(key, uid, composite);
      this.trackBoard(uid, key);
    }
    return Promise.resolve();
  }

  public addToArchiveLeaderboard(n: number, uid: string, composite: number): Promise<void> {
    const key = `fold:p:${n}:alb`;
    const zset = this.getZSet(key);
    const existing = zset.find((entry) => entry.member === uid);
    if (!existing || composite < existing.score) {
      this.upsertZSet(key, uid, composite);
      this.trackBoard(uid, key);
    }
    return Promise.resolve();
  }

  public addToWeeklyLeaderboard(week: string, uid: string, composite: number): Promise<void> {
    const key = `fold:w:${week}:lb`;
    this.upsertZSet(key, uid, composite);
    this.trackBoard(uid, key);
    return Promise.resolve();
  }

  public addToStreakLeaderboard(uid: string, streak: number): Promise<void> {
    const key = 'fold:streak:lb';
    this.upsertZSet(key, uid, -streak);
    this.trackBoard(uid, key);
    return Promise.resolve();
  }

  private boardKey(n: number, board: LeaderboardBoard): string {
    if (board === 'today') return `fold:p:${n}:lb`;
    if (board === 'unlimited') return 'fold:all:lb';
    if (board === 'practice') return `fold:p:${n}:plb`;
    if (board === 'week') return `fold:w:${isoWeekForDate(new Date(this.clock()))}:lb`;
    return 'fold:streak:lb';
  }

  private formatEntry(
    rank: number,
    entry: ZSetEntry,
    board: LeaderboardBoard,
    currentUid: string | null,
  ): LeaderboardEntry {
    const names = this.hashes.get('fold:names');
    const userMap = this.hashes.get(`fold:u:${entry.member}`);
    const mappedName = names?.get(entry.member);
    const savedName = userMap?.get('username');
    const username =
      mappedName && mappedName.length > 0
        ? mappedName
        : savedName && savedName.length > 0
          ? savedName
          : entry.member;
    if (board === 'streak') {
      return {
        rank,
        uid: entry.member,
        username,
        score: Math.max(0, Math.round(-entry.score)),
        streak: Math.max(0, Math.round(-entry.score)),
        isCurrent: entry.member === currentUid,
      };
    }
    if (board === 'unlimited' || board === 'week') {
      const totalStars = Math.max(0, Math.ceil(-entry.score / COMPOSITE_TIME_SCALE));
      const userMap = this.hashes.get(`fold:u:${entry.member}`);
      const solvedCount =
        board === 'unlimited' && userMap ? parseInt(userMap.get('finished') ?? '0', 10) : undefined;
      return {
        rank,
        uid: entry.member,
        username,
        score: entry.score,
        totalStars,
        ...(solvedCount !== undefined ? { solvedCount } : {}),
        isCurrent: entry.member === currentUid,
      };
    }
    const folds = Math.floor(entry.score / COMPOSITE_TIME_SCALE);
    const timeMs = entry.score % COMPOSITE_TIME_SCALE;
    return {
      rank,
      uid: entry.member,
      username,
      score: entry.score,
      folds,
      timeMs,
      isCurrent: entry.member === currentUid,
    };
  }

  public getLeaderboard(
    n: number,
    uid: string | null,
    board: LeaderboardBoard,
    limit = 50,
  ): Promise<readonly LeaderboardEntry[]> {
    const zset = this.getZSet(this.boardKey(n, board));
    const result: LeaderboardEntry[] = zset
      .slice(0, limit)
      .map((entry, idx) => this.formatEntry(idx + 1, entry, board, uid));

    if (uid) {
      const idx = zset.findIndex((entry) => entry.member === uid);
      if (idx >= limit && zset[idx]) {
        result.push(this.formatEntry(idx + 1, zset[idx], board, uid));
      }
    }
    return Promise.resolve(result);
  }

  public getRankInBoard(
    n: number,
    uid: string,
    board: LeaderboardBoard,
  ): Promise<{ rank: number; total: number } | null> {
    const zset = this.getZSet(this.boardKey(n, board));
    const idx = zset.findIndex((entry) => entry.member === uid);
    if (idx < 0) return Promise.resolve(null);
    return Promise.resolve({ rank: idx + 1, total: zset.length });
  }

  public incrementDistribution(n: number, bucket: string): Promise<void> {
    const key = `fold:p:${n}:dist`;
    let map = this.hashes.get(key);
    if (!map) {
      map = new Map();
      this.hashes.set(key, map);
    }
    const current = parseInt(map.get(bucket) ?? '0', 10);
    map.set(bucket, String(current + 1));
    return Promise.resolve();
  }

  public incrementPlayerCount(n: number): Promise<number> {
    const key = `fold:p:${n}:count`;
    const next = parseInt(this.getString(key) ?? '0', 10) + 1;
    this.setString(key, String(next), 120 * 86400);
    return Promise.resolve(next);
  }

  public getCommunityStats(n: number): Promise<CommunityStats> {
    const playersToday = parseInt(this.getString(`fold:p:${n}:count`) ?? '0', 10);
    const distMap = this.hashes.get(`fold:p:${n}:dist`) ?? new Map<string, string>();
    const order = ['Par', '+1', '+2', '+3', '+4+', 'DNF'];
    const distribution: DistributionBucket[] = order
      .map((bucket) => ({ bucket, count: parseInt(distMap.get(bucket) ?? '0', 10) }))
      .filter((entry) => entry.count > 0 || entry.bucket === 'Par');
    const perfects = parseInt(distMap.get('Par') ?? '0', 10);
    const total = distribution.reduce((sum, item) => sum + item.count, 0);
    const avgScore =
      total > 0
        ? Math.round(
            (distribution.reduce((sum, item) => {
              const offset = item.bucket === 'Par' ? 0 : item.bucket === '+1' ? 1 : item.bucket === '+2' ? 2 : item.bucket === '+3' ? 3 : 4;
              return sum + offset * item.count;
            }, 0) /
              total) *
              10,
          ) / 10
        : 0;
    return Promise.resolve({ playersToday, avgScore, perfects, distribution });
  }

  public getUser(uid: string): Promise<StoredUser | null> {
    const map = this.hashes.get(`fold:u:${uid}`);
    if (!map || map.size === 0) return Promise.resolve(null);
    return Promise.resolve({
      username: map.get('username') ?? '',
      played: parseInt(map.get('played') ?? '0', 10),
      finished: parseInt(map.get('finished') ?? '0', 10),
      perfects: parseInt(map.get('perfects') ?? '0', 10),
      totalStars: parseInt(map.get('totalStars') ?? '0', 10),
      unlimitedSolved: parseInt(map.get('unlimitedSolved') ?? '0', 10),
      totalElapsedMs: parseInt(map.get('totalElapsedMs') ?? '0', 10),
      weekKey: map.get('weekKey') ?? null,
      weekStars: parseInt(map.get('weekStars') ?? '0', 10),
      weekSeconds: parseInt(map.get('weekSeconds') ?? '0', 10),
      curStreak: parseInt(map.get('curStreak') ?? '0', 10),
      maxStreak: parseInt(map.get('maxStreak') ?? '0', 10),
      freezes: parseInt(map.get('freezes') ?? '0', 10),
      lastOfficialN: map.get('lastOfficialN') ? parseInt(map.get('lastOfficialN')!, 10) : null,
      sound: map.get('sound') === 'true',
      reducedMotion: map.get('reducedMotion') === 'true',
      flairOptIn: map.get('flairOptIn') === 'true',
      highContrast: map.get('highContrast') === 'true',
      tutorialSeen: map.get('tutorialSeen') === 'true',
      lastFreezeUsedN: map.get('lastFreezeUsedN') ? parseInt(map.get('lastFreezeUsedN')!, 10) : null,
      personalDist: map.get('personalDist')
        ? (JSON.parse(map.get('personalDist')!) as Record<string, number>)
        : {},
    });
  }

  public setUser(uid: string, data: Partial<StoredUser>): Promise<void> {
    const key = `fold:u:${uid}`;
    let map = this.hashes.get(key);
    if (!map) {
      map = new Map();
      this.hashes.set(key, map);
    }
    for (const [field, value] of Object.entries(data)) {
      if (value === undefined) continue;
      if (value === null) {
        map.delete(field);
      } else if (field === 'personalDist') {
        map.set(field, JSON.stringify(value));
      } else {
        map.set(field, String(value));
      }
    }
    return Promise.resolve();
  }

  public setUsername(uid: string, username: string): Promise<void> {
    let names = this.hashes.get('fold:names');
    if (!names) {
      names = new Map();
      this.hashes.set('fold:names', names);
    }
    names.set(uid, username);
    return Promise.resolve();
  }

  public deleteUserData(uid: string): Promise<void> {
    const boards = this.userBoards.get(uid);
    if (boards) {
      for (const key of boards) {
        const zset = this.zsets.get(key);
        if (zset) {
          this.zsets.set(
            key,
            zset.filter((entry) => entry.member !== uid),
          );
        }
      }
      this.userBoards.delete(uid);
    }
    this.hashes.delete(`fold:u:${uid}`);
    this.hashes.get('fold:names')?.delete(uid);
    this.rateHits.delete(uid);

    for (const key of Array.from(this.strings.keys())) {
      if (key.endsWith(`:${uid}`)) {
        this.strings.delete(key);
      }
    }
    return Promise.resolve();
  }

  public async getUserSettingsOrDefault(uid: string | null): Promise<UserSettings> {
    if (!uid) return DEFAULT_SETTINGS;
    const user = await this.getUser(uid);
    if (!user) return DEFAULT_SETTINGS;
    return {
      sound: user.sound,
      reducedMotion: user.reducedMotion,
      flairOptIn: user.flairOptIn,
      highContrast: user.highContrast,
      tutorialSeen: user.tutorialSeen,
    };
  }
}
