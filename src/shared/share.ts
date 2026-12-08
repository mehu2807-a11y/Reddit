import { foldStars, starGlyphs } from './scoring';
import type { FoldShareResult } from './types';

export function buildFoldShare(result: FoldShareResult): string {
  const cleanNote = result.note ? result.note.replace(/\s+/g, ' ').trim().slice(0, 120) : '';
  const suffix = cleanNote.length > 0 ? `\n\n"${cleanNote}"` : '';

  if (result.gaveUp === true || result.folds === null) {
    return `Fold #${result.puzzleNumber} · gave up · Streak ${result.streak}${suffix}`;
  }

  const stars = foldStars(result.folds, result.par);
  const foldLabel = result.folds === 1 ? 'fold' : 'folds';
  const progress = '▢'.repeat(result.folds - 1) + '▣';
  return [
    `Fold #${result.puzzleNumber} · ${result.folds} ${foldLabel} (par ${result.par}) · ${starGlyphs(stars)}`,
    progress,
    `Streak ${result.streak}`,
  ].join('\n') + suffix;
}
