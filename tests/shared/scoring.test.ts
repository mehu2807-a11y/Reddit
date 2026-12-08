import { describe, expect, it } from 'vitest';
import {
  compareComposite,
  foldDistributionBucket,
  foldOfficialComposite,
  foldPracticeComposite,
  foldRankInfo,
  foldStars,
  foldVerdict,
  formatFoldFlair,
  origamiTitleForSheet,
  starGlyphs,
  weeklyComposite,
} from '../../src/shared/scoring';

describe('Fold leaderboard scoring', () => {
  it('ranks fewer folds first and breaks ties by elapsed time', () => {
    const threeSlow = foldOfficialComposite(3, 8_000);
    const threeFast = foldOfficialComposite(3, 2_000);
    const fourFast = foldOfficialComposite(4, 1);
    expect(compareComposite(threeFast, threeSlow)).toBeLessThan(0);
    expect(compareComposite(threeSlow, fourFast)).toBeLessThan(0);
    expect(threeFast).toBe(30_002_000);
    expect(foldPracticeComposite(3, 2_000)).toBe(threeFast);
  });

  it('caps elapsed time at 9,999,999 ms', () => {
    expect(foldOfficialComposite(2, 20_000_000)).toBe(29_999_999);
  });

  it('ranks weekly stars before aggregate elapsed seconds', () => {
    expect(weeklyComposite(12, 500)).toBeLessThan(weeklyComposite(11, 1));
    expect(weeklyComposite(12, 100)).toBeLessThan(weeklyComposite(12, 200));
    expect(weeklyComposite(3, 45)).toBe(-29_999_955);
  });
});

describe('Fold stars, verdicts, buckets, and ranks', () => {
  it('matches par / par+1 / par+2-or-more boundaries', () => {
    expect(foldStars(3, 3)).toBe(3);
    expect(foldStars(4, 3)).toBe(2);
    expect(foldStars(5, 3)).toBe(1);
    expect(foldStars(8, 3)).toBe(1);
    expect(foldStars(3, 3, true)).toBe(0);
    expect(starGlyphs(2)).toBe('★★☆');
    expect(starGlyphs(0)).toBe('☆☆☆');
  });

  it('maps verdicts and distribution buckets cleanly', () => {
    expect(foldVerdict(3)).toBe('Masterpiece');
    expect(foldVerdict(2)).toBe('Crisp');
    expect(foldVerdict(1)).toBe('Neat');
    expect(foldVerdict(0)).toBe('Keep folding');
    expect(foldVerdict(3, true)).toBe('Keep folding');

    expect(foldDistributionBucket(3, 3)).toBe('Par');
    expect(foldDistributionBucket(4, 3)).toBe('+1');
    expect(foldDistributionBucket(5, 3)).toBe('+2');
    expect(foldDistributionBucket(6, 3)).toBe('+3');
    expect(foldDistributionBucket(7, 3)).toBe('+4+');
    expect(foldDistributionBucket(3, 3, true)).toBe('DNF');
  });

  it('computes Fold ranks and flair format', () => {
    expect(foldRankInfo(0).name).toBe('Crease');
    expect(foldRankInfo(0).nextRank).toBe('Pleat');
    expect(foldRankInfo(15).name).toBe('Pleat');
    expect(foldRankInfo(50).name).toBe('Origamist');
    expect(foldRankInfo(120).name).toBe('Paper Master');
    expect(foldRankInfo(250).name).toBe('Grand Folder');
    expect(foldRankInfo(500)).toEqual({
      name: 'Thousand Cranes',
      nextRank: null,
      nextStars: null,
      progress: 1,
    });
    expect(formatFoldFlair('Origamist', 12)).toBe('Fold · Origamist · 🔥12');
    expect(origamiTitleForSheet(1)).toBe(origamiTitleForSheet(1));
    expect(origamiTitleForSheet(1)).not.toBe(origamiTitleForSheet(1, true));
  });
});
