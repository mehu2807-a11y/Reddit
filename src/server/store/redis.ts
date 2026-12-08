import { redis } from '@devvit/web/server';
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

const PREFIX = 'fold:';
const EXPIRE_SECONDS = 120 * 24 * 60 * 60;

function expirationDate(): Date {
  return new Date(Date.now() + EXPIRE_SECONDS * 1000);
}

function dayPostKey(n: number): string {
  return `${PREFIX}day:${n}:post`;
}
function dayStickyKey(n: number): string {
  return `${PREFIX}day:${n}:sticky`;
}
function postKey(postId: string): string {
  return `${PREFIX}post:${postId}`;
}
function startKey(n: number, uid: string): string {
  return `${PREFIX}p:${n}:start:${uid}`;
}
function progKey(n: number, uid: string): string {
  return `${PREFIX}p:${n}:prog:${uid}`;
}
function resKey(n: number, uid: string): string {
  return `${PREFIX}p:${n}:res:${uid}`;
}
function shareKey(n: number, uid: string): string {
  return `${PREFIX}p:${n}:share:${uid}`;
}
function rateKey(uid: string): string {
  return `${PREFIX}rate:${uid}:${Math.floor(Date.now() / 1000)}`;
}
function lbKey(n: number): string {
  return `${PREFIX}p:${n}:lb`;
}
function plbKey(n: number): string {
  return `${PREFIX}p:${n}:plb`;
}
function albKey(n: number): string {
  return `${PREFIX}p:${n}:alb`;
}
function distKey(n: number): string {
  return `${PREFIX}p:${n}:dist`;
}
function countKey(n: number): string {
  return `${PREFIX}p:${n}:count`;
}
function weekLbKey(week: string): string {
  return `${PREFIX}w:${week}:lb`;
}
function streakLbKey(): string {
  return `${PREFIX}streak:lb`;
}
function allLbKey(): string {
  return `${PREFIX}all:lb`;
}
function unlimitedStartKey(level: number, uid: string): string {
  return `${PREFIX}ul:${level}:start:${uid}`;
}
function userUnlimitedKey(uid: string): string {
  return `${PREFIX}u:${uid}:ulevels`;
}
function userKey(uid: string): string {
  return `${PREFIX}u:${uid}`;
}
function userBoardsKey(uid: string): string {
  return `${PREFIX}u:${uid}:boards`;
}
function userPuzzlesKey(uid: string): string {
  return `${PREFIX}u:${uid}:puzzles`;
}
function namesKey(): string {
  return `${PREFIX}names`;
}

const DEFAULT_SETTINGS: UserSettings = {
  sound: false,
  reducedMotion: false,
  flairOptIn: false,
  highContrast: false,
  tutorialSeen: false,
};

export class RedisFoldStore implements FoldStore {
  public now(): number {
    return Date.now();
  }

  public async getDayPost(n: number): Promise<string | null> {
    return (await redis.get(dayPostKey(n))) ?? null;
  }

  public async setDayPost(n: number, postId: string): Promise<void> {
    await redis.set(dayPostKey(n), postId, { expiration: expirationDate() });
  }

  public async getDaySticky(n: number): Promise<string | null> {
    return (await redis.get(dayStickyKey(n))) ?? null;
  }

  public async setDaySticky(n: number, commentId: string): Promise<void> {
    await redis.set(dayStickyKey(n), commentId, { expiration: expirationDate() });
  }

  public async getPostPuzzle(postId: string): Promise<number | null> {
    const val = await redis.get(postKey(postId));
    return val !== undefined ? parseInt(val, 10) : null;
  }

  public async setPostPuzzle(postId: string, n: number): Promise<void> {
    await redis.set(postKey(postId), String(n), { expiration: expirationDate() });
  }

  public async getStartTime(n: number, uid: string): Promise<number | null> {
    const val = await redis.get(startKey(n, uid));
    return val !== undefined ? parseInt(val, 10) : null;
  }

  public async setStartTime(n: number, uid: string, timeMs: number): Promise<void> {
    await redis.set(startKey(n, uid), String(timeMs), { expiration: expirationDate() });
    await redis.hSet(userPuzzlesKey(uid), { [String(n)]: '1' });
  }

  public async getUnlimitedStartTime(level: number, uid: string): Promise<number | null> {
    const val = await redis.get(unlimitedStartKey(level, uid));
    return val !== undefined ? parseInt(val, 10) : null;
  }

  public async setUnlimitedStartTime(level: number, uid: string, timeMs: number): Promise<void> {
    await redis.set(unlimitedStartKey(level, uid), String(timeMs), { expiration: expirationDate() });
    await redis.hSet(userUnlimitedKey(uid), { [String(level)]: '1' });
  }

  public async getInProgress(n: number, uid: string): Promise<StoredInProgress | null> {
    const val = await redis.get(progKey(n, uid));
    return val !== undefined ? (JSON.parse(val) as StoredInProgress) : null;
  }

  public async setInProgress(n: number, uid: string, state: StoredInProgress): Promise<void> {
    await redis.set(progKey(n, uid), JSON.stringify(state), { expiration: expirationDate() });
    await redis.hSet(userPuzzlesKey(uid), { [String(n)]: '1' });
  }

  public async deleteInProgress(n: number, uid: string): Promise<void> {
    await redis.del(progKey(n, uid));
  }

  public async getResult(n: number, uid: string): Promise<FoldResultSummary | null> {
    const val = await redis.get(resKey(n, uid));
    return val !== undefined ? (JSON.parse(val) as FoldResultSummary) : null;
  }

  public async setResult(n: number, uid: string, result: FoldResultSummary): Promise<void> {
    await redis.set(resKey(n, uid), JSON.stringify(result), { expiration: expirationDate() });
    await redis.hSet(userPuzzlesKey(uid), { [String(n)]: '1' });
  }

  public async hasShared(n: number, uid: string): Promise<string | null> {
    return (await redis.get(shareKey(n, uid))) ?? null;
  }

  public async markShared(n: number, uid: string, permalink: string): Promise<void> {
    await redis.set(shareKey(n, uid), permalink, { expiration: expirationDate() });
    await redis.hSet(userPuzzlesKey(uid), { [String(n)]: '1' });
  }

  public async checkRateLimit(uid: string, maxPerSecond: number): Promise<boolean> {
    const key = rateKey(uid);
    const count = await redis.incrBy(key, 1);
    if (count === 1) {
      await redis.expire(key, 2);
    }
    return count <= maxPerSecond;
  }

  private async trackUserBoard(uid: string, boardKey: string): Promise<void> {
    await redis.hSet(userBoardsKey(uid), { [boardKey]: '1' });
  }

  public async addToLeaderboard(n: number, uid: string, composite: number): Promise<void> {
    const key = lbKey(n);
    await redis.zAdd(key, { member: uid, score: composite });
    await this.trackUserBoard(uid, key);
  }

  public async addToUnlimitedLeaderboard(uid: string, composite: number): Promise<void> {
    const key = allLbKey();
    await redis.zAdd(key, { member: uid, score: composite });
    await this.trackUserBoard(uid, key);
  }

  public async addToPracticeLeaderboard(n: number, uid: string, composite: number): Promise<void> {
    const key = plbKey(n);
    const existing = await redis.zScore(key, uid);
    if (existing === undefined || composite < existing) {
      await redis.zAdd(key, { member: uid, score: composite });
      await this.trackUserBoard(uid, key);
    }
  }

  public async addToArchiveLeaderboard(n: number, uid: string, composite: number): Promise<void> {
    const key = albKey(n);
    const existing = await redis.zScore(key, uid);
    if (existing === undefined || composite < existing) {
      await redis.zAdd(key, { member: uid, score: composite });
      await this.trackUserBoard(uid, key);
    }
  }

  public async addToWeeklyLeaderboard(week: string, uid: string, composite: number): Promise<void> {
    const key = weekLbKey(week);
    await redis.zAdd(key, { member: uid, score: composite });
    await this.trackUserBoard(uid, key);
  }

  public async addToStreakLeaderboard(uid: string, streak: number): Promise<void> {
    const key = streakLbKey();
    await redis.zAdd(key, { member: uid, score: -streak });
    await this.trackUserBoard(uid, key);
  }

  private boardKey(n: number, board: LeaderboardBoard): string {
    if (board === 'today') return lbKey(n);
    if (board === 'unlimited') return allLbKey();
    if (board === 'practice') return plbKey(n);
    if (board === 'week') return weekLbKey(isoWeekForDate(new Date(this.now())));
    return streakLbKey();
  }

  private formatEntry(
    rank: number,
    member: string,
    score: number,
    username: string,
    board: LeaderboardBoard,
    currentUid: string | null,
    solvedCount?: number,
  ): LeaderboardEntry {
    if (board === 'streak') {
      return {
        rank,
        uid: member,
        username,
        score: Math.max(0, Math.round(-score)),
        streak: Math.max(0, Math.round(-score)),
        isCurrent: member === currentUid,
      };
    }
    if (board === 'unlimited' || board === 'week') {
      return {
        rank,
        uid: member,
        username,
        score,
        totalStars: Math.max(0, Math.ceil(-score / COMPOSITE_TIME_SCALE)),
        ...(solvedCount !== undefined ? { solvedCount } : {}),
        isCurrent: member === currentUid,
      };
    }
    return {
      rank,
      uid: member,
      username,
      score,
      folds: Math.floor(score / COMPOSITE_TIME_SCALE),
      timeMs: score % COMPOSITE_TIME_SCALE,
      isCurrent: member === currentUid,
    };
  }

  public async getLeaderboard(
    n: number,
    uid: string | null,
    board: LeaderboardBoard,
    limit = 50,
  ): Promise<readonly LeaderboardEntry[]> {
    const key = this.boardKey(n, board);
    const top = await redis.zRange(key, 0, limit - 1, { by: 'rank' });
    const members = top.map((entry) => entry.member);

    let callerRank: number | undefined;
    let callerScore: number | undefined;
    if (uid && !members.includes(uid)) {
      callerRank = await redis.zRank(key, uid);
      if (callerRank !== undefined && callerRank >= limit) {
        callerScore = await redis.zScore(key, uid);
        members.push(uid);
      }
    }

    let nameValues: (string | null)[] = [];
    if (members.length > 0) {
      try {
        nameValues = (await redis.hMGet(namesKey(), members)) ?? [];
      } catch {
        nameValues = [];
      }
    }

    const solvedRaw =
      board === 'unlimited' && members.length > 0
        ? await Promise.all(
            members.map((member) => redis.hGet(userKey(member), 'finished').catch(() => undefined)),
          )
        : [];

    const nameMap = new Map<string, string>();
    const solvedMap = new Map<string, number>();
    const missingNameMembers: string[] = [];
    members.forEach((member, idx) => {
      const resolved = nameValues[idx];
      if (resolved && resolved.length > 0) {
        nameMap.set(member, resolved);
      } else {
        missingNameMembers.push(member);
      }
      const solvedVal = solvedRaw[idx];
      if (solvedVal !== undefined) {
        const parsedSolved = parseInt(solvedVal, 10);
        if (!Number.isNaN(parsedSolved)) solvedMap.set(member, parsedSolved);
      }
    });

    if (missingNameMembers.length > 0) {
      const fallbackNames = await Promise.all(
        missingNameMembers.map((member) =>
          redis.hGet(userKey(member), 'username').catch(() => undefined),
        ),
      );
      missingNameMembers.forEach((member, idx) => {
        const resolved = fallbackNames[idx];
        if (resolved && resolved.length > 0) {
          nameMap.set(member, resolved);
        }
      });
    }

    const entries: LeaderboardEntry[] = top.map((entry, idx) =>
      this.formatEntry(
        idx + 1,
        entry.member,
        entry.score,
        nameMap.get(entry.member) ?? entry.member,
        board,
        uid,
        solvedMap.get(entry.member),
      ),
    );

    if (uid && callerRank !== undefined && callerRank >= limit && callerScore !== undefined) {
      entries.push(
        this.formatEntry(
          callerRank + 1,
          uid,
          callerScore,
          nameMap.get(uid) ?? uid,
          board,
          uid,
          solvedMap.get(uid),
        ),
      );
    }

    return entries;
  }

  public async getRankInBoard(
    n: number,
    uid: string,
    board: LeaderboardBoard,
  ): Promise<{ rank: number; total: number } | null> {
    const key = this.boardKey(n, board);
    const [rank, total] = await Promise.all([redis.zRank(key, uid), redis.zCard(key)]);
    if (rank === undefined) return null;
    return { rank: rank + 1, total };
  }

  public async incrementDistribution(n: number, bucket: string): Promise<void> {
    await redis.hIncrBy(distKey(n), bucket, 1);
  }

  public async incrementPlayerCount(n: number): Promise<number> {
    return redis.incrBy(countKey(n), 1);
  }

  public async getCommunityStats(n: number): Promise<CommunityStats> {
    const [countRaw, distRaw] = await Promise.all([
      redis.get(countKey(n)),
      redis.hGetAll(distKey(n)),
    ]);
    const playersToday = countRaw !== undefined ? parseInt(countRaw, 10) : 0;
    const order = ['Par', '+1', '+2', '+3', '+4+', 'DNF'];
    const distribution: DistributionBucket[] = order
      .map((bucket) => ({ bucket, count: parseInt(distRaw[bucket] ?? '0', 10) }))
      .filter((entry) => entry.count > 0 || entry.bucket === 'Par');
    const perfects = parseInt(distRaw.Par ?? '0', 10);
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
    return { playersToday, avgScore, perfects, distribution };
  }

  public async getUser(uid: string): Promise<StoredUser | null> {
    const data = await redis.hGetAll(userKey(uid));
    if (Object.keys(data).length === 0) return null;
    return {
      username: data.username ?? '',
      played: parseInt(data.played ?? '0', 10),
      finished: parseInt(data.finished ?? '0', 10),
      perfects: parseInt(data.perfects ?? '0', 10),
      totalStars: parseInt(data.totalStars ?? '0', 10),
      unlimitedSolved: parseInt(data.unlimitedSolved ?? '0', 10),
      totalElapsedMs: parseInt(data.totalElapsedMs ?? '0', 10),
      weekKey: data.weekKey ?? null,
      weekStars: parseInt(data.weekStars ?? '0', 10),
      weekSeconds: parseInt(data.weekSeconds ?? '0', 10),
      curStreak: parseInt(data.curStreak ?? '0', 10),
      maxStreak: parseInt(data.maxStreak ?? '0', 10),
      freezes: parseInt(data.freezes ?? '0', 10),
      lastOfficialN: data.lastOfficialN ? parseInt(data.lastOfficialN, 10) : null,
      sound: data.sound === 'true',
      reducedMotion: data.reducedMotion === 'true',
      flairOptIn: data.flairOptIn === 'true',
      highContrast: data.highContrast === 'true',
      tutorialSeen: data.tutorialSeen === 'true',
      lastFreezeUsedN: data.lastFreezeUsedN ? parseInt(data.lastFreezeUsedN, 10) : null,
      personalDist: data.personalDist
        ? (JSON.parse(data.personalDist) as Record<string, number>)
        : {},
    };
  }

  public async setUser(uid: string, data: Partial<StoredUser>): Promise<void> {
    const toSet: Record<string, string> = {};
    const toDelete: string[] = [];
    for (const [field, value] of Object.entries(data)) {
      if (value === undefined) continue;
      if (value === null) {
        toDelete.push(field);
      } else if (field === 'personalDist') {
        toSet[field] = JSON.stringify(value);
      } else {
        toSet[field] = String(value);
      }
    }
    if (Object.keys(toSet).length > 0) {
      await redis.hSet(userKey(uid), toSet);
    }
    if (toDelete.length > 0) {
      await redis.hDel(userKey(uid), toDelete);
    }
  }

  public async setUsername(uid: string, username: string): Promise<void> {
    await redis.hSet(namesKey(), { [uid]: username });
  }

  public async deleteUserData(uid: string): Promise<void> {
    const [boards, puzzleKeys, ulevelKeys] = await Promise.all([
      redis.hKeys(userBoardsKey(uid)),
      redis.hKeys(userPuzzlesKey(uid)),
      redis.hKeys(userUnlimitedKey(uid)),
    ]);

    for (const board of boards) {
      await redis.zRem(board, [uid]);
    }

    const keysToDelete = [userBoardsKey(uid), userPuzzlesKey(uid), userUnlimitedKey(uid), userKey(uid)];
    for (const nStr of puzzleKeys) {
      const n = parseInt(nStr, 10);
      if (Number.isInteger(n)) {
        keysToDelete.push(
          startKey(n, uid),
          progKey(n, uid),
          resKey(n, uid),
          shareKey(n, uid),
        );
      }
    }
    for (const lvlStr of ulevelKeys) {
      const lvl = parseInt(lvlStr, 10);
      if (Number.isInteger(lvl)) {
        keysToDelete.push(unlimitedStartKey(lvl, uid));
      }
    }
    await Promise.all([
      redis.del(...keysToDelete),
      redis.hDel(namesKey(), [uid]),
    ]);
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
