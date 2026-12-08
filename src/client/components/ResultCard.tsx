import React, { useEffect, useState } from 'react';
import { formatUtcCountdown } from '../../shared/date';
import { foldDistributionBucket, foldVerdict } from '../../shared/scoring';
import type { CommunityStats, FoldResultSummary } from '../../shared/types';
import { STRINGS } from '../strings';
import { FlameIcon, StarIcon } from './PaperIcons';

interface ResultCardProps {
  readonly result: FoldResultSummary;
  readonly streak: number;
  readonly freezeUsed: boolean;
  readonly rank: number | null;
  readonly totalPlayers: number;
  readonly community: CommunityStats;
  readonly loggedIn: boolean;
  readonly isArchive: boolean;
  readonly isUnlimited: boolean;
  readonly totalCareerStars?: number;
  readonly unlimitedSolvedCount?: number;
  readonly loadingNext?: boolean;
  readonly reducedMotion: boolean;
  readonly showConfetti: boolean;
  readonly onShare: () => void;
  readonly onNextPuzzle: () => void;
  readonly onPractice: () => void;
  readonly onLeaderboard: () => void;
}

const CONFETTI_COLORS = ['#F26B5B', '#1FA39A', '#F5B700', '#3D4BA8'];

export function ResultCard({
  result,
  streak,
  freezeUsed,
  rank,
  totalPlayers,
  community,
  loggedIn,
  isArchive,
  isUnlimited,
  totalCareerStars,
  unlimitedSolvedCount,
  loadingNext = false,
  reducedMotion,
  showConfetti,
  onShare,
  onNextPuzzle,
  onPractice,
  onLeaderboard,
}: ResultCardProps): React.JSX.Element {
  const [countdown, setCountdown] = useState(() => formatUtcCountdown(new Date()));

  useEffect(() => {
    if (isUnlimited) return undefined;
    const id = window.setInterval(() => {
      setCountdown(formatUtcCountdown(new Date()));
    }, 1000);
    return () => window.clearInterval(id);
  }, [isUnlimited]);

  const verdict = foldVerdict(result.stars, result.gaveUp);
  const myBucket = foldDistributionBucket(
    result.folds ?? result.par,
    result.par,
    result.gaveUp,
  );
  const buckets = ['Par', '+1', '+2', '+3', '+4+', 'DNF'];
  const countMap = new Map(community.distribution.map((d) => [d.bucket, d.count]));
  const maxCount = Math.max(1, ...buckets.map((b) => countMap.get(b) ?? 0));
  const pctRank =
    rank !== null && totalPlayers > 0
      ? Math.max(1, Math.ceil((rank / totalPlayers) * 100))
      : null;

  return (
    <section className="result-card" aria-label="Puzzle result">
      {showConfetti && !reducedMotion && !result.gaveUp && (
        <div className="confetti-layer" aria-hidden="true">
          {Array.from({ length: 24 }, (_, idx) => (
            <span
              key={idx}
              className="confetti-piece"
              style={{
                ['--left' as string]: `${((idx * 37) % 94) + 3}%`,
                ['--delay' as string]: `${(idx % 6) * 65}ms`,
                ['--rot' as string]: `${(idx * 53) % 360}deg`,
                background: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
              }}
            />
          ))}
        </div>
      )}

      {isUnlimited && (
        <p className="result-unlimited-tag">
          Unlimited #{result.puzzleNumber}
          {result.sizeLabel ? ` · ${result.sizeLabel}` : ''}
        </p>
      )}

      <div className="result-stars-row" role="img" aria-label={`${result.stars} out of 3 stars`}>
        {[1, 2, 3].map((n) => (
          <span key={n} className={`result-star-slot ${result.stars >= n ? 'is-filled' : ''}`}>
            <StarIcon filled={result.stars >= n} />
          </span>
        ))}
      </div>

      <div className="result-score-display">
        {result.gaveUp || result.folds === null
          ? 'DNF'
          : `${result.folds} ${result.folds === 1 ? 'fold' : 'folds'}`}
      </div>
      <p className="result-par-sub">Par {result.par}</p>
      <h2 className="result-verdict">{verdict}</h2>

      {isUnlimited ? (
        <div className="result-streak-row">
          {loggedIn ? (
            <>
              <span className="streak-pill">
                <span>
                  {totalCareerStars ?? result.stars}★ total · {unlimitedSolvedCount ?? result.puzzleNumber} unlimited
                </span>
              </span>
              {rank !== null && totalPlayers > 0 && (
                <span className="freeze-pill">
                  Live rank #{rank} of {totalPlayers}
                </span>
              )}
            </>
          ) : (
            <span className="freeze-pill">Log in to save ★ to the live leaderboard</span>
          )}
        </div>
      ) : (
        <>
          <div className="result-streak-row">
            <span className="streak-pill">
              <FlameIcon />
              <span>Streak {streak}</span>
            </span>
            {freezeUsed && <span className="freeze-pill">{STRINGS.freezeUsed}</span>}
          </div>

          {rank !== null && totalPlayers > 0 && (
            <p className="result-rank-line">
              #{rank.toLocaleString()} of {totalPlayers.toLocaleString()}
              {pctRank !== null ? ` · top ${pctRank}%` : ''}
            </p>
          )}

          <div className="histogram-box" role="group" aria-label="Community score distribution">
            <div className="histogram-bars">
              {buckets.map((bucket) => {
                const count = countMap.get(bucket) ?? 0;
                const heightPct = count > 0 ? Math.max(14, Math.round((count / maxCount) * 100)) : 8;
                const isMine = bucket === myBucket;
                return (
                  <div key={bucket} className={`hist-col ${isMine ? 'is-mine' : ''}`}>
                    <span className="hist-val">{count > 0 ? count : ''}</span>
                    <div className="hist-track">
                      <div className="hist-bar" style={{ height: `${heightPct}%` }} />
                    </div>
                    <span className="hist-label">{bucket}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <p className="countdown-line">Next daily puzzle in {countdown}</p>
        </>
      )}

      <div className="result-actions">
        {isUnlimited ? (
          <button
            type="button"
            className="primary-btn"
            onClick={onNextPuzzle}
            disabled={loadingNext}
          >
            {loadingNext ? STRINGS.loadingNextPuzzle : STRINGS.nextPuzzle}
          </button>
        ) : (
          <>
            {loggedIn && !isArchive && (
              <button type="button" className="primary-btn" onClick={onShare}>
                {STRINGS.shareResult}
              </button>
            )}
            <button
              type="button"
              className={loggedIn && !isArchive ? 'secondary-btn' : 'primary-btn'}
              onClick={onNextPuzzle}
              disabled={loadingNext}
            >
              {loadingNext ? STRINGS.loadingNextPuzzle : STRINGS.playUnlimited}
            </button>
          </>
        )}
        <div className="result-secondary-row">
          <button type="button" className="secondary-btn" onClick={onPractice}>
            {STRINGS.practiceBoard}
          </button>
          <button type="button" className="secondary-btn" onClick={onLeaderboard}>
            {STRINGS.leaderboard}
          </button>
        </div>
      </div>
    </section>
  );
}
