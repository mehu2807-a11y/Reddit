import React, { useEffect, useState } from 'react';
import { formatUtcCountdown } from '../../shared/date';
import { foldDistributionBucket, foldVerdict, origamiTitleForSheet } from '../../shared/scoring';
import type { CommunityStats, Fold, FoldResultSummary } from '../../shared/types';
import { STRINGS } from '../strings';
import { FlameIcon, StarIcon } from './PaperIcons';

function formatFoldPathChip(moves: readonly Fold[]): string {
  return moves
    .map((f) => {
      const arrow =
        f.side === 'L' ? '→' : f.side === 'R' ? '←' : f.side === 'T' ? '↓' : '↑';
      return `${f.mode === 'over' ? 'Fold' : 'Tuck'} ${arrow}`;
    })
    .join(' · ');
}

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
  readonly boardSizeLabel: string;
  readonly subredditName?: string;
  readonly totalCareerStars?: number;
  readonly unlimitedSolvedCount?: number;
  readonly loadingNext?: boolean;
  readonly reducedMotion: boolean;
  readonly showConfetti: boolean;
  readonly solvedMoves?: readonly Fold[];
  readonly shareText: string;
  readonly shareNote: string;
  readonly onShareNoteChange: (note: string) => void;
  readonly username: string;
  readonly sharePosting: boolean;
  readonly sharePermalink: string | null;
  readonly shareError: string | null;
  readonly submitError?: string | null;
  readonly retryingSubmit?: boolean;
  readonly onRetrySubmit?: () => void;
  readonly onPostComment: () => void;
  readonly onNextPuzzle: () => void;
  readonly onPractice: () => void;
  readonly onLeaderboard: () => void;
  readonly onStats: () => void;
}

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
  boardSizeLabel,
  subredditName,
  totalCareerStars,
  unlimitedSolvedCount,
  loadingNext = false,
  reducedMotion,
  showConfetti,
  solvedMoves,
  shareText,
  shareNote,
  onShareNoteChange,
  username,
  sharePosting,
  sharePermalink,
  shareError,
  submitError,
  retryingSubmit = false,
  onRetrySubmit,
  onPostComment,
  onNextPuzzle,
  onPractice,
  onLeaderboard,
  onStats,
}: ResultCardProps): React.JSX.Element {
  const [countdown, setCountdown] = useState(() => formatUtcCountdown(new Date()));
  const [showShareBox, setShowShareBox] = useState(false);

  useEffect(() => {
    setShowShareBox(false);
  }, [result.puzzleNumber, isUnlimited]);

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
  const canShareDaily = loggedIn && !isArchive && !isUnlimited;
  const sheetTitle = origamiTitleForSheet(result.puzzleNumber, isUnlimited);

  const scoreLabel =
    result.gaveUp || result.folds === null
      ? 'DNF'
      : `${result.folds} ${result.folds === 1 ? 'fold' : 'folds'}`;
  const chopLabel =
    result.gaveUp || result.folds === null
      ? 'ARCHIVED'
      : result.stars === 3
        ? 'PERFECT'
        : result.stars === 2
          ? 'CLEAN FOLD'
          : 'SOLVED';

  return (
    <section className="result-card" aria-label="Puzzle result">
      <p className="result-unlimited-tag">
        {isUnlimited
          ? `Unlimited #${result.puzzleNumber} · ${sheetTitle}${result.sizeLabel ? ` · ${result.sizeLabel}` : ''}`
          : `${isArchive ? 'Archive' : 'Daily'} #${result.puzzleNumber} · ${sheetTitle} · ${boardSizeLabel}`}
      </p>

      <div
        className="result-stars-row"
        role="img"
        aria-label={`${result.stars} out of 3 stars`}
        title={`${result.stars}/3 stars`}
      >
        {[1, 2, 3].map((n) => (
          <span key={n} className={`result-star-slot ${result.stars >= n ? 'is-filled' : ''}`}>
            <StarIcon filled={result.stars >= n} />
          </span>
        ))}
      </div>

      <div className="result-score-hero">
        <div className="result-score-display">{scoreLabel}</div>
        <span
          className={`result-seal ${showConfetti && !reducedMotion && !result.gaveUp ? 'is-fresh' : ''}`}
          title="Verdict"
          aria-hidden="true"
        >
          {chopLabel}
        </span>
      </div>
      <p className="result-verdict-line">
        Par {result.par} · <strong>{verdict}</strong>
      </p>
      {solvedMoves && solvedMoves.length > 0 && !result.gaveUp && (
        <p className="result-fold-line">{formatFoldPathChip(solvedMoves)}</p>
      )}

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
            <span className="streak-pill" title="Daily streak">
              <FlameIcon />
              <span>Streak {streak}</span>
            </span>
            {loggedIn && totalCareerStars !== undefined && (
              <span className="freeze-pill">{totalCareerStars}★ career</span>
            )}
            {freezeUsed && <span className="freeze-pill">{STRINGS.freezeUsed}</span>}
          </div>

          {rank !== null && totalPlayers > 0 && (
            <p className="result-rank-line">
              {totalPlayers === 1
                ? 'First solve today · #1'
                : `#${rank.toLocaleString()} of ${totalPlayers.toLocaleString()}${pctRank !== null ? ` · top ${pctRank}%` : ''}`}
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

      {canShareDaily && showShareBox && (
        <div className="inline-share-box" role="region" aria-label="Share your result">
          <pre className="share-preview">{shareText}</pre>
          {sharePermalink !== null ? (
            <div className="share-success">
              <p><strong>{STRINGS.posted}</strong></p>
              {sharePermalink.length > 0 && (
                <a
                  href={sharePermalink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="link-btn"
                >
                  {STRINGS.viewComment}
                </a>
              )}
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setShowShareBox(false)}
              >
                {STRINGS.done}
              </button>
            </div>
          ) : (
            <>
              <input
                type="text"
                className="share-note-input"
                maxLength={120}
                value={shareNote}
                onChange={(e) => onShareNoteChange(e.target.value)}
                placeholder="Add a spoiler-free note (optional)"
                aria-label="Optional thread note"
                disabled={sharePosting}
              />
              <p className="modal-muted">
                Reply from u/{username} under today&apos;s thread.
              </p>
              {shareError && <p className="error-inline">{shareError}</p>}
              <div className="result-secondary-grid">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setShowShareBox(false)}
                  disabled={sharePosting}
                >
                  {STRINGS.cancel}
                </button>
                <button
                  type="button"
                  className="primary-btn"
                  onClick={onPostComment}
                  disabled={sharePosting}
                >
                  {sharePosting ? 'Posting…' : STRINGS.postReply}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {submitError && (
        <div className="result-sync-warning" role="alert">
          <p className="error-inline">Score not saved to leaderboard: {submitError}</p>
          {onRetrySubmit && (
            <button
              type="button"
              className="secondary-btn"
              onClick={onRetrySubmit}
              disabled={retryingSubmit}
            >
              {retryingSubmit ? 'Saving…' : 'Retry saving score'}
            </button>
          )}
        </div>
      )}

      <div className="result-actions">
        <button
          type="button"
          className="primary-btn"
          onClick={onNextPuzzle}
          disabled={loadingNext}
        >
          {loadingNext
            ? STRINGS.loadingNextPuzzle
            : isUnlimited
              ? STRINGS.nextPuzzle
              : STRINGS.playUnlimited}
        </button>

        <div className="result-secondary-grid">
          {canShareDaily ? (
            <button
              type="button"
              className="secondary-btn"
              onClick={() => setShowShareBox((v) => !v)}
              aria-expanded={showShareBox}
            >
              {STRINGS.shareResult}
            </button>
          ) : (
            <button type="button" className="secondary-btn" onClick={onPractice}>
              {STRINGS.practiceBoard}
            </button>
          )}
          <button type="button" className="secondary-btn" onClick={onLeaderboard}>
            {STRINGS.leaderboard}
          </button>
          {canShareDaily && (
            <>
              <button type="button" className="secondary-btn" onClick={onPractice}>
                {STRINGS.practiceBoard}
              </button>
              <button type="button" className="secondary-btn" onClick={onStats}>
                Stats
              </button>
            </>
          )}
        </div>

        {subredditName && !isUnlimited && (
          <a
            href={`https://www.reddit.com/r/${subredditName}`}
            target="_blank"
            rel="noopener noreferrer"
            className="subreddit-prompt"
          >
            {STRINGS.followSubreddit} r/{subredditName} for daily puzzles ↗
          </a>
        )}
      </div>
    </section>
  );
}
