import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  foldOfficialComposite,
  foldPracticeComposite,
  unlimitedComposite,
  weeklyComposite,
} from '../../src/shared/scoring';
import { isoWeekForDate } from '../../src/shared/date';

const state = {
  strings: new Map<string, string>(),
  hashes: new Map<string, Map<string, string>>(),
  zsets: new Map<string, { member: string; score: number }[]>(),
  failHMGet: false,
};

function sortZSet(list: { member: string; score: number }[]): void {
  list.sort((a, b) => a.score - b.score || a.member.localeCompare(b.member));
}

vi.mock('@devvit/web/server', () => {
  const redisMock = {
    get: (key: string): Promise<string | undefined> => Promise.resolve(state.strings.get(key)),
    set: (key: string, value: string): Promise<string> => {
      state.strings.set(key, value);
      return Promise.resolve('OK');
    },
    del: (...keys: string[]): Promise<void> => {
      for (const k of keys) {
        state.strings.delete(k);
        state.hashes.delete(k);
        state.zsets.delete(k);
      }
      return Promise.resolve();
    },
    incrBy: (key: string, value: number): Promise<number> => {
      const next = (parseInt(state.strings.get(key) ?? '0', 10) || 0) + value;
      state.strings.set(key, String(next));
      return Promise.resolve(next);
    },
    expire: (): Promise<void> => Promise.resolve(undefined),
    zAdd: (key: string, ...members: { member: string; score: number }[]): Promise<number> => {
      let zset = state.zsets.get(key);
      if (!zset) {
        zset = [];
        state.zsets.set(key, zset);
      }
      let added = 0;
      for (const entry of members) {
        const idx = zset.findIndex((item) => item.member === entry.member);
        if (idx >= 0) {
          zset[idx] = { member: entry.member, score: entry.score };
        } else {
          zset.push({ member: entry.member, score: entry.score });
          added += 1;
        }
      }
      sortZSet(zset);
      return Promise.resolve(added);
    },
    zRange: (
      key: string,
      start: number | string,
      stop: number | string,
      options?: { reverse?: boolean; by: 'score' | 'lex' | 'rank' },
    ): Promise<{ member: string; score: number }[]> => {
      const zset = [...(state.zsets.get(key) ?? [])];
      if (options?.reverse) zset.reverse();
      const s = Number(start);
      const e = Number(stop);
      return Promise.resolve(zset.slice(s, e + 1));
    },
    zRem: (key: string, members: string[]): Promise<number> => {
      const zset = state.zsets.get(key);
      if (!zset) return Promise.resolve(0);
      const before = zset.length;
      state.zsets.set(
        key,
        zset.filter((entry) => !members.includes(entry.member)),
      );
      return Promise.resolve(before - (state.zsets.get(key)?.length ?? 0));
    },
    zScore: (key: string, member: string): Promise<number | undefined> =>
      Promise.resolve(state.zsets.get(key)?.find((entry) => entry.member === member)?.score),
    zRank: (key: string, member: string): Promise<number | undefined> => {
      const idx = state.zsets.get(key)?.findIndex((entry) => entry.member === member) ?? -1;
      return Promise.resolve(idx >= 0 ? idx : undefined);
    },
    zCard: (key: string): Promise<number> => Promise.resolve(state.zsets.get(key)?.length ?? 0),
    hGet: (key: string, field: string): Promise<string | undefined> =>
      Promise.resolve(state.hashes.get(key)?.get(field)),
    hMGet: (key: string, fields: string[]): Promise<(string | null)[]> => {
      if (state.failHMGet) {
        return Promise.reject(new Error('simulated HMGet error'));
      }
      const hash = state.hashes.get(key);
      return Promise.resolve(fields.map((field) => hash?.get(field) ?? null));
    },
    hSet: (key: string, fieldValues: Record<string, string>): Promise<number> => {
      let hash = state.hashes.get(key);
      if (!hash) {
        hash = new Map();
        state.hashes.set(key, hash);
      }
      let added = 0;
      for (const [k, v] of Object.entries(fieldValues)) {
        if (!hash.has(k)) added += 1;
        hash.set(k, v);
      }
      return Promise.resolve(added);
    },
    hGetAll: (key: string): Promise<Record<string, string>> => {
      const hash = state.hashes.get(key);
      if (!hash) return Promise.resolve({});
      return Promise.resolve(Object.fromEntries(hash.entries()));
    },
    hDel: (key: string, fields: string[]): Promise<number> => {
      const hash = state.hashes.get(key);
      if (!hash) return Promise.resolve(0);
      let removed = 0;
      for (const f of fields) {
        if (hash.delete(f)) removed += 1;
      }
      return Promise.resolve(removed);
    },
    hKeys: (key: string): Promise<string[]> =>
      Promise.resolve(Array.from(state.hashes.get(key)?.keys() ?? [])),
    hIncrBy: (key: string, field: string, value: number): Promise<number> => {
      let hash = state.hashes.get(key);
      if (!hash) {
        hash = new Map();
        state.hashes.set(key, hash);
      }
      const next = (parseInt(hash.get(field) ?? '0', 10) || 0) + value;
      hash.set(field, String(next));
      return Promise.resolve(next);
    },
  };
  return { redis: redisMock };
});

import { RedisFoldStore } from '../../src/server/store/redis';

describe('RedisFoldStore leaderboard & name resolution', () => {
  let store: RedisFoldStore;

  beforeEach(() => {
    state.strings.clear();
    state.hashes.clear();
    state.zsets.clear();
    state.failHMGet = false;
    store = new RedisFoldStore();
  });

  it('orders multi-player entries accurately across today, unlimited, week, streak, and practice', async () => {
    const week = isoWeekForDate(new Date());

    await Promise.all([
      store.setUser('t2_alice', { username: 'alice', finished: 3, totalStars: 8 }),
      store.setUsername('t2_alice', 'alice'),
      store.setUser('t2_bob', { username: 'bob', finished: 2, totalStars: 6 }),
      store.setUsername('t2_bob', 'bob'),
    ]);

    await Promise.all([
      store.addToLeaderboard(8, 't2_alice', foldOfficialComposite(3, 9_500)),
      store.addToLeaderboard(8, 't2_bob', foldOfficialComposite(2, 4_200)),
      store.addToUnlimitedLeaderboard('t2_alice', unlimitedComposite(8, 20)),
      store.addToUnlimitedLeaderboard('t2_bob', unlimitedComposite(6, 10)),
      store.addToWeeklyLeaderboard(week, 't2_alice', weeklyComposite(8, 20)),
      store.addToWeeklyLeaderboard(week, 't2_bob', weeklyComposite(6, 10)),
      store.addToStreakLeaderboard('t2_alice', 4),
      store.addToStreakLeaderboard('t2_bob', 2),
      store.addToPracticeLeaderboard(8, 't2_bob', foldPracticeComposite(2, 0)),
    ]);

    const today = await store.getLeaderboard(8, 't2_alice', 'today');
    expect(today.map((e) => [e.rank, e.username, e.folds, e.timeMs, e.isCurrent])).toEqual([
      [1, 'bob', 2, 4200, false],
      [2, 'alice', 3, 9500, true],
    ]);

    const unlimited = await store.getLeaderboard(8, 't2_bob', 'unlimited');
    expect(
      unlimited.map((e) => [e.rank, e.username, e.totalStars, e.solvedCount, e.isCurrent]),
    ).toEqual([
      [1, 'alice', 8, 3, false],
      [2, 'bob', 6, 2, true],
    ]);

    const weekly = await store.getLeaderboard(8, 't2_bob', 'week');
    expect(weekly.map((e) => [e.username, e.totalStars])).toEqual([
      ['alice', 8],
      ['bob', 6],
    ]);

    const streak = await store.getLeaderboard(8, 't2_alice', 'streak');
    expect(streak.map((e) => [e.username, e.streak])).toEqual([
      ['alice', 4],
      ['bob', 2],
    ]);

    const practice = await store.getLeaderboard(8, 't2_bob', 'practice');
    expect(practice.map((e) => [e.username, e.folds])).toEqual([['bob', 2]]);
  });

  it('falls back cleanly to per-user hash username when fold:names hMGet fails or misses entries', async () => {
    await Promise.all([
      store.setUser('t2_friend', { username: 'foldfriend', finished: 1 }),
      store.addToLeaderboard(8, 't2_friend', foldOfficialComposite(2, 1500)),
      store.addToUnlimitedLeaderboard('t2_friend', unlimitedComposite(3, 5)),
    ]);

    // Missing in fold:names hash
    let rows = await store.getLeaderboard(8, null, 'today');
    expect(rows[0]?.username).toBe('foldfriend');

    // Simulated hMGet failure on Redis
    state.failHMGet = true;
    rows = await store.getLeaderboard(8, null, 'unlimited');
    expect(rows[0]).toMatchObject({ username: 'foldfriend', totalStars: 3, solvedCount: 1 });
  });
});
