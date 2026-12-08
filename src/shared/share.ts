import { foldStars, starGlyphs } from './scoring';
import type { FoldShareResult } from './types';

export function buildFoldShare(result: FoldShareResult): string {
  if (result.gaveUp === true || result.folds === null) {
    return `Fold #${result.puzzleNumber} · gave up · Streak ${result.streak}`;
  }

  const stars = foldStars(result.folds, result.par);
  const foldLabel = result.folds === 1 ? 'fold' : 'folds';
  const progress = '▢'.repeat(result.folds - 1) + '▣';
  return [
    `Fold #${result.puzzleNumber} · ${result.folds} ${foldLabel} (par ${result.par}) · ${starGlyphs(stars)}`,
    progress,
    `Streak ${result.streak}`,
  ].join('\n');
}
