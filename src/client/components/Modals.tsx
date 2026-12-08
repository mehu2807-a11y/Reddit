import React, { useState } from 'react';
import type {
  LeaderboardBoard,
  LeaderboardEntry,
  UserSettings,
  UserStatsSummary,
} from '../../shared/types';
import { STRINGS } from '../strings';
import { PaperCell } from './PaperCell';

function avatarColor(name: string): string {
  const palette = ['#F26B5B', '#1FA39A', '#D9562F', '#3D4BA8'];
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return palette[Math.abs(hash) % palette.length];
}

export function HelpModal({
  highContrast,
  onClose,
  onReplayTutorial,
}: {
  readonly highContrast: boolean;
  readonly onClose: () => void;
  readonly onReplayTutorial: () => void;
}): React.JSX.Element {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-sheet" role="dialog" aria-modal="true" aria-label="How to play Fold" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>How to play</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close help">
            ✕
          </button>
        </div>
        <ol className="help-list">
          {STRINGS.helpRules.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ol>
        <div className="legend-row" role="group" aria-label="Paper colors and patterns">
          <div className="legend-item">
            <div className="legend-swatch"><PaperCell color={0} compact highContrast={highContrast} /></div>
            <span>Coral (dots)</span>
          </div>
          <div className="legend-item">
            <div className="legend-swatch"><PaperCell color={1} compact highContrast={highContrast} /></div>
            <span>Teal (stripes)</span>
          </div>
          <div className="legend-item">
            <div className="legend-swatch"><PaperCell color={2} compact highContrast={highContrast} /></div>
            <span>Sun (solid)</span>
          </div>
          <div className="legend-item">
            <div className="legend-swatch"><PaperCell color={3} compact highContrast={highContrast} /></div>
            <span>Ink (triangles)</span>
          </div>
          <div className="legend-item">
            <div className="legend-swatch"><PaperCell color={1} up="B" compact highContrast={highContrast} /></div>
            <span>Back grain</span>
          </div>
        </div>
        <div className="modal-actions">
          <button type="button" className="secondary-btn" onClick={onReplayTutorial}>
            {STRINGS.replayTutorial}
          </button>
          <button type="button" className="primary-btn" onClick={onClose}>
            {STRINGS.gotIt}
          </button>
        </div>
      </div>
    </div>
  );
}

export function StatsModal({
  stats,
  loggedIn,
  onClose,
}: {
  readonly stats: UserStatsSummary | null;
  readonly loggedIn: boolean;
  readonly onClose: () => void;
}): React.JSX.Element {
  const winPct =
    stats && stats.played > 0 ? Math.round((stats.finished / stats.played) * 100) : 0;
  const distBuckets = ['Par', '+1', '+2', '+3', '+4+', 'DNF'];
  const maxBucket = Math.max(
    1,
    ...distBuckets.map((b) => stats?.personalDist[b] ?? 0),
  );

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-sheet" role="dialog" aria-modal="true" aria-label="Your Fold stats" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Your stats</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close stats">
            ✕
          </button>
        </div>

        {!loggedIn ? (
          <p className="modal-muted">{STRINGS.loggedOutBanner}</p>
        ) : !stats ? (
          <div className="skeleton-box" />
        ) : (
          <>
            <div className="stats-grid">
              <div className="stat-box"><strong>{stats.played}</strong><span>Played</span></div>
              <div className="stat-box"><strong>{winPct}%</strong><span>Win %</span></div>
              <div className="stat-box"><strong>{stats.perfects}</strong><span>Perfects</span></div>
              <div className="stat-box"><strong>{stats.curStreak}</strong><span>Streak</span></div>
              <div className="stat-box"><strong>{stats.maxStreak}</strong><span>Best streak</span></div>
              <div className="stat-box"><strong>{stats.totalStars}</strong><span>Total stars</span></div>
            </div>

            <div className="rank-card">
              <div className="rank-card-top">
                <span>Rank: <strong>{stats.rank}</strong></span>
                {stats.nextRank ? (
                  <span className="modal-muted">Next: {stats.nextRank}</span>
                ) : (
                  <span className="modal-muted">Top rank reached</span>
                )}
              </div>
              <div className="rank-track" aria-hidden="true">
                <div className="rank-fill" style={{ width: `${Math.round(stats.rankProgress * 100)}%` }} />
              </div>
              <p className="stats-unlimited-note">
                Unlimited solved: <strong>{stats.unlimitedSolved}</strong>
              </p>
            </div>

            <div className="dist-section">
              <h3>Fold distribution</h3>
              <div className="dist-bars">
                {distBuckets.map((bucket) => {
                  const count = stats.personalDist[bucket] ?? 0;
                  const pct = Math.max(8, Math.round((count / maxBucket) * 100));
                  return (
                    <div key={bucket} className="dist-row">
                      <span className="dist-label">{bucket}</span>
                      <div className="dist-bar-wrap">
                        <div className="dist-bar" style={{ width: count === 0 ? '4%' : `${pct}%` }} />
                      </div>
                      <span className="dist-count">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        <div className="modal-actions">
          <button type="button" className="primary-btn" onClick={onClose}>
            {STRINGS.close}
          </button>
        </div>
      </div>
    </div>
  );
}

export function LeaderboardModal({
  board,
  entries,
  loading,
  onSelectBoard,
  onClose,
}: {
  readonly board: LeaderboardBoard;
  readonly entries: readonly LeaderboardEntry[];
  readonly loading: boolean;
  readonly onSelectBoard: (board: LeaderboardBoard) => void;
  readonly onClose: () => void;
}): React.JSX.Element {
  const tabs: readonly { id: LeaderboardBoard; label: string }[] = [
    { id: 'today', label: 'Today' },
    { id: 'unlimited', label: 'Unlimited' },
    { id: 'week', label: 'This week' },
    { id: 'streak', label: 'Streaks' },
  ];

  const formatScore = (entry: LeaderboardEntry): string => {
    if (board === 'streak') return `${entry.streak ?? entry.score}d`;
    if (board === 'unlimited') {
      const stars = `${entry.totalStars ?? 0}★`;
      return entry.solvedCount !== undefined ? `${stars} · ${entry.solvedCount} solved` : stars;
    }
    if (board === 'week') return `${entry.totalStars ?? 0}★`;
    const folds = entry.folds ?? 0;
    const secs = ((entry.timeMs ?? 0) / 1000).toFixed(1);
    return `${folds} ${folds === 1 ? 'fold' : 'folds'} · ${secs}s`;
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-sheet" role="dialog" aria-modal="true" aria-label="Leaderboard" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Leaderboard</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close leaderboard">
            ✕
          </button>
        </div>

        <div className="lb-tabs" role="tablist">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={board === tab.id}
              className={`lb-tab ${board === tab.id ? 'is-active' : ''}`}
              onClick={() => onSelectBoard(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <p className="lb-explain">{STRINGS.leaderboardNotes[board] ?? ''}</p>

        <div className="lb-list">
          {loading ? (
            <div className="skeleton-box" />
          ) : entries.length === 0 ? (
            <p className="modal-muted">No entries on this board yet.</p>
          ) : (
            entries.map((entry) => {
              const initial = (entry.username || 'P').slice(0, 1).toUpperCase();
              return (
                <div
                  key={`${entry.uid}-${entry.rank}`}
                  className={`lb-row ${entry.isCurrent ? 'is-current' : ''}`}
                >
                  <span className="lb-rank">#{entry.rank}</span>
                  <span className="lb-avatar" style={{ background: avatarColor(entry.username || entry.uid) }} aria-hidden="true">
                    {initial}
                  </span>
                  <span className="lb-name">u/{entry.username || entry.uid}</span>
                  <span className="lb-score">{formatScore(entry)}</span>
                </div>
              );
            })
          )}
        </div>

        <div className="modal-actions">
          <button type="button" className="primary-btn" onClick={onClose}>
            {STRINGS.close}
          </button>
        </div>
      </div>
    </div>
  );
}

export function SettingsModal({
  settings,
  loggedIn,
  onChange,
  onDeleteData,
  onClose,
}: {
  readonly settings: UserSettings;
  readonly loggedIn: boolean;
  readonly onChange: (patch: Partial<UserSettings>) => void;
  readonly onDeleteData: () => Promise<void>;
  readonly onClose: () => void;
}): React.JSX.Element {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleConfirmDelete = async (): Promise<void> => {
    setDeleting(true);
    try {
      await onDeleteData();
      setConfirmDelete(false);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-sheet" role="dialog" aria-modal="true" aria-label="Settings" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{STRINGS.settings.title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close settings">
            ✕
          </button>
        </div>

        <div className="settings-list">
          <label className="setting-row">
            <span>{STRINGS.settings.sound}</span>
            <input
              type="checkbox"
              checked={settings.sound}
              onChange={(e) => onChange({ sound: e.target.checked })}
            />
          </label>
          <label className="setting-row">
            <span>{STRINGS.settings.reducedMotion}</span>
            <input
              type="checkbox"
              checked={settings.reducedMotion}
              onChange={(e) => onChange({ reducedMotion: e.target.checked })}
            />
          </label>
          <label className="setting-row">
            <span>{STRINGS.settings.highContrast}</span>
            <input
              type="checkbox"
              checked={settings.highContrast}
              onChange={(e) => onChange({ highContrast: e.target.checked })}
            />
          </label>
          <label className="setting-row">
            <span>{STRINGS.settings.flairOptIn}</span>
            <input
              type="checkbox"
              checked={settings.flairOptIn}
              disabled={!loggedIn}
              onChange={(e) => onChange({ flairOptIn: e.target.checked })}
            />
          </label>
        </div>

        {loggedIn && (
          <div className="danger-zone">
            {!confirmDelete ? (
              <button
                type="button"
                className="danger-btn"
                onClick={() => setConfirmDelete(true)}
              >
                {STRINGS.settings.deleteData}
              </button>
            ) : (
              <div className="confirm-inline">
                <p><strong>{STRINGS.settings.deleteConfirmTitle}</strong></p>
                <p className="modal-muted">{STRINGS.settings.deleteConfirmBody}</p>
                <div className="modal-actions">
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => setConfirmDelete(false)}
                    disabled={deleting}
                  >
                    {STRINGS.cancel}
                  </button>
                  <button
                    type="button"
                    className="danger-solid-btn"
                    onClick={() => void handleConfirmDelete()}
                    disabled={deleting}
                  >
                    {deleting ? 'Deleting…' : STRINGS.settings.deleteConfirmBtn}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="modal-actions">
          <button type="button" className="primary-btn" onClick={onClose}>
            {STRINGS.done}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ShareSheet({
  text,
  username,
  posting,
  postedPermalink,
  error,
  onConfirm,
  onCancel,
}: {
  readonly text: string;
  readonly username: string;
  readonly posting: boolean;
  readonly postedPermalink: string | null;
  readonly error: string | null;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}): React.JSX.Element {
  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal-sheet" role="dialog" aria-modal="true" aria-label="Share your result" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Share result</h2>
          <button type="button" className="icon-btn" onClick={onCancel} aria-label="Close share sheet">
            ✕
          </button>
        </div>
        <pre className="share-preview">{text}</pre>
        {postedPermalink !== null ? (
          <div className="share-success">
            <p><strong>{STRINGS.posted}</strong></p>
            {postedPermalink.length > 0 && (
              <a
                href={postedPermalink}
                target="_blank"
                rel="noopener noreferrer"
                className="link-btn"
              >
                {STRINGS.viewComment}
              </a>
            )}
            <div className="modal-actions">
              <button type="button" className="primary-btn" onClick={onCancel}>
                {STRINGS.done}
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className="modal-muted">
              This will post a reply from your account u/{username} under today&apos;s results comment.
            </p>
            {error && <p className="error-inline">{error}</p>}
            <div className="modal-actions">
              <button type="button" className="secondary-btn" onClick={onCancel} disabled={posting}>
                {STRINGS.cancel}
              </button>
              <button type="button" className="primary-btn" onClick={onConfirm} disabled={posting}>
                {posting ? 'Posting…' : STRINGS.postReply}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function ConfirmModal({
  title,
  body,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  readonly title: string;
  readonly body: string;
  readonly confirmLabel: string;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}): React.JSX.Element {
  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal-sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{title}</h2>
        </div>
        <p className="modal-muted">{body}</p>
        <div className="modal-actions">
          <button type="button" className="secondary-btn" onClick={onCancel}>
            {STRINGS.cancel}
          </button>
          <button type="button" className="primary-btn" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
