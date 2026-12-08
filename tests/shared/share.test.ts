import { describe, expect, it } from 'vitest';
import { buildFoldShare } from '../../src/shared/share';

describe('Fold share text', () => {
  it('matches the exact solved format', () => {
    const text = buildFoldShare({ puzzleNumber: 88, folds: 4, par: 3, streak: 3 });
    expect(text).toBe('Fold #88 · 4 folds (par 3) · ★★☆\n▢▢▢▣\nStreak 3');
  });

  it('matches the exact DNF format', () => {
    expect(buildFoldShare({ puzzleNumber: 88, folds: null, par: 3, streak: 0 })).toBe(
      'Fold #88 · gave up · Streak 0',
    );
    expect(buildFoldShare({ puzzleNumber: 88, folds: 9, par: 3, streak: 0, gaveUp: true })).toBe(
      'Fold #88 · gave up · Streak 0',
    );
  });

  it('is spoiler-free and at most 200 characters', () => {
    const text = buildFoldShare({ puzzleNumber: 400, folds: 5, par: 5, streak: 123 });
    expect(text.length).toBeLessThanOrEqual(200);
    expect(text).not.toMatch(/\b\d+\s*[,;:]\s*\d+\b/);
    expect(text).not.toMatch(/\b(left|right|top|bottom|row|col|over|under)\b/i);
    expect(text).not.toContain('solution');

    const withNote = buildFoldShare({
      puzzleNumber: 1,
      folds: 2,
      par: 2,
      streak: 1,
      note: '  Fun   switch!  ',
    });
    expect(withNote).toContain('"Fun switch!"');
  });
});
