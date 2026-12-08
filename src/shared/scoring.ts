export const COMPOSITE_TIME_LIMIT = 9_999_999;
export const COMPOSITE_TIME_SCALE = 10_000_000;

function elapsedForComposite(elapsedMs: number): number {
  if (!Number.isFinite(elapsedMs)) {
    throw new RangeError('Elapsed time must be finite');
  }
  return Math.min(Math.max(0, Math.floor(elapsedMs)), COMPOSITE_TIME_LIMIT);
}

export function foldOfficialComposite(folds: number, elapsedMs: number): number {
  if (!Number.isInteger(folds) || folds < 0) {
    throw new RangeError('Folds must be a non-negative integer');
  }
  return folds * COMPOSITE_TIME_SCALE + elapsedForComposite(elapsedMs);
}

export const foldPracticeComposite = foldOfficialComposite;

export function weeklyComposite(totalStars: number, totalElapsedSeconds: number): number {
  if (!Number.isFinite(totalStars) || !Number.isFinite(totalElapsedSeconds)) {
    throw new RangeError('Weekly totals must be finite');
  }
  return -totalStars * COMPOSITE_TIME_SCALE + Math.min(Math.max(0, Math.floor(totalElapsedSeconds)), COMPOSITE_TIME_LIMIT);
}

export const unlimitedComposite = weeklyComposite;

/** Return a positive value when the left result ranks below the right result. */
export function compareComposite(left: number, right: number): number {
  return left - right;
}

export function foldStars(folds: number, par: number, gaveUp = false): 0 | 1 | 2 | 3 {
  if (gaveUp) {
    return 0;
  }
  if (!Number.isInteger(folds) || !Number.isInteger(par) || folds < par || par < 0) {
    throw new RangeError('A solved run cannot use fewer folds than par');
  }
  if (folds === par) {
    return 3;
  }
  return folds === par + 1 ? 2 : 1;
}

export function starGlyphs(stars: 0 | 1 | 2 | 3): string {
  return '★'.repeat(stars) + '☆'.repeat(3 - stars);
}

export function foldVerdict(stars: 0 | 1 | 2 | 3, gaveUp = false): string {
  if (gaveUp || stars === 0) return 'Keep folding';
  if (stars === 3) return 'Masterpiece';
  if (stars === 2) return 'Crisp';
  return 'Neat';
}

export function foldDistributionBucket(folds: number, par: number, gaveUp = false): string {
  if (gaveUp) return 'DNF';
  const delta = folds - par;
  if (delta <= 0) return 'Par';
  if (delta === 1) return '+1';
  if (delta === 2) return '+2';
  if (delta === 3) return '+3';
  return '+4+';
}

export const FOLD_RANKS = [
  { stars: 0, name: 'Crease' },
  { stars: 15, name: 'Pleat' },
  { stars: 50, name: 'Origamist' },
  { stars: 120, name: 'Paper Master' },
  { stars: 250, name: 'Grand Folder' },
  { stars: 500, name: 'Thousand Cranes' },
] as const;

export function foldRankInfo(totalStars: number): {
  name: string;
  nextRank: string | null;
  nextStars: number | null;
  progress: number;
} {
  let current = FOLD_RANKS[0] as (typeof FOLD_RANKS)[number];
  let next: (typeof FOLD_RANKS)[number] | null = null;

  for (let i = FOLD_RANKS.length - 1; i >= 0; i -= 1) {
    if (totalStars >= FOLD_RANKS[i].stars) {
      current = FOLD_RANKS[i];
      next = i < FOLD_RANKS.length - 1 ? FOLD_RANKS[i + 1] : null;
      break;
    }
  }

  if (!next) {
    return { name: current.name, nextRank: null, nextStars: null, progress: 1 };
  }

  const span = next.stars - current.stars;
  const progress = span > 0 ? Math.min(1, Math.max(0, (totalStars - current.stars) / span)) : 1;
  return { name: current.name, nextRank: next.name, nextStars: next.stars, progress };
}

export function formatFoldFlair(rank: string, streak: number): string {
  return `Fold · ${rank} · 🔥${streak}`;
}

const ORIGAMI_TITLES: readonly string[] = [
  'Crane Wing',
  'Bamboo Leaf',
  'Paper Lantern',
  'River Stone',
  'Morning Seal',
  'Cedar Knot',
  'Lotus Square',
  'Torii Gate',
  'Silk Fan',
  'Pine Crest',
  'Sunset Stamp',
  'Tide Pool',
  'Maple Fold',
  'Moss Garden',
  'Heron Wing',
  'Reed Mat',
  'Amber Grid',
  'Indigo Dye',
  'Shoji Frame',
  'Moon Bridge',
  'Terracotta Tile',
  'Tea Bowl',
  'Cloud Scroll',
  'Wind Chime',
  'Koi Scale',
  'Ginkgo Leaf',
  'Kite Diamond',
  'Sashiko Cross',
  'Paper Boat',
  'Star Anise',
  'Horizon Line',
  'Winter Frost',
];

export function origamiTitleForSheet(n: number, unlimited = false): string {
  const index = Math.abs(Math.floor(n) * 7 + (unlimited ? 13 : 0)) % ORIGAMI_TITLES.length;
  return ORIGAMI_TITLES[index] ?? 'Paper Fold';
}
