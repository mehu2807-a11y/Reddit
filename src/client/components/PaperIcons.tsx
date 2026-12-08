import React from 'react';
import type { Fold } from '../../shared/types';

export function FoldWordmark({ compact = false }: { compact?: boolean }): React.JSX.Element {
  return (
    <svg
      className={compact ? 'wordmark-svg compact' : 'wordmark-svg'}
      viewBox="0 0 116 36"
      role="img"
      aria-label="Fold"
    >
      <text
        x="2"
        y="28"
        fontFamily="Fraunces, Georgia, serif"
        fontWeight="600"
        fontSize="30"
        fill="currentColor"
        letterSpacing="-0.5"
      >
        Fol
      </text>
      {/* Stylized 'd' with a folded top-right paper corner */}
      <g transform="translate(49, 3)">
        <path
          d="M14 2 V25 H6 C2.5 25 0 22.5 0 19 C0 15.5 2.5 13 6 13 H14"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <polygon points="14,2 22,9 14,9" fill="var(--accent)" />
        <line x1="14" y1="2" x2="14" y2="9" stroke="currentColor" strokeWidth="1.2" />
      </g>
    </svg>
  );
}

export function HelpIcon(): React.JSX.Element {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.6 2.6 0 0 1 5 .8c0 1.8-2.5 2.2-2.5 3.7" />
      <circle cx="12" cy="17.2" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function StatsIcon(): React.JSX.Element {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="13" width="4" height="7" rx="1" />
      <rect x="10" y="5" width="4" height="15" rx="1" />
      <rect x="16" y="9" width="4" height="11" rx="1" />
    </svg>
  );
}

export function SettingsIcon(): React.JSX.Element {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.86 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}

export function TrophyIcon(): React.JSX.Element {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 21h8" />
      <path d="M12 17v4" />
      <path d="M7 4h10v6a5 5 0 0 1-10 0V4z" />
      <path d="M7 6H4a2 2 0 0 0 0 4h3" />
      <path d="M17 6h3a2 2 0 0 1 0 4h-3" />
    </svg>
  );
}

export function InfinityIcon(): React.JSX.Element {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18.178 8c5.096 0 5.096 8 0 8-5.095 0-7.133-8-12.739-8-4.585 0-4.585 8 0 8 5.606 0 7.644-8 12.74-8z" />
    </svg>
  );
}

export function UndoIcon(): React.JSX.Element {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 14L4 9l5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
    </svg>
  );
}

export function ResetIcon(): React.JSX.Element {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}

export function FlipViewIcon(): React.JSX.Element {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3v18" strokeDasharray="3 3" />
      <path d="M8 7H4v10h4" />
      <path d="M16 7h4v10h-4" />
      <path d="M17 4l3 3-3 3" />
    </svg>
  );
}

export function FlameIcon(): React.JSX.Element {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="var(--accent)" aria-hidden="true">
      <path d="M12.8 2.4c.4 3-1.4 4.8-2.6 6.1-1 1.1-1.7 2-1.7 3.4 0 1.4 1 2.6 2.5 2.6 1.7 0 2.8-1.4 2.8-3.2 0-.8-.2-1.6-.6-2.3 2.7 1.3 4.8 4 4.8 7.1 0 3.5-2.7 6-6.2 6C8.1 22 5.5 19.4 5.5 16c0-2.8 1.5-5 3.3-7 1.3-1.4 2.8-3.4 4-6.6z" />
    </svg>
  );
}

export function StarIcon({ filled }: { filled: boolean }): React.JSX.Element {
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 24 24"
      fill={filled ? '#F5B700' : 'none'}
      stroke={filled ? '#C99200' : 'var(--crease)'}
      strokeWidth="1.8"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polygon points="12 2.6 14.9 8.5 21.4 9.4 16.7 14 17.8 20.5 12 17.4 6.2 20.5 7.3 14 2.6 9.4 9.1 8.5" />
    </svg>
  );
}

export function FoldMotionIcon({ fold }: { fold: Fold }): React.JSX.Element {
  const isOver = fold.mode === 'over';
  if (fold.axis === 'V') {
    const fromLeft = fold.side === 'L';
    return (
      <svg width="28" height="24" viewBox="0 0 28 24" fill="none" aria-hidden="true">
        <rect x="3" y="4" width="10" height="16" rx="2" fill={fromLeft ? 'var(--accent)' : 'var(--surface-2)'} stroke="currentColor" strokeWidth="1.5" opacity={fromLeft ? (isOver ? 0.95 : 0.45) : 1} />
        <rect x="15" y="4" width="10" height="16" rx="2" fill={!fromLeft ? 'var(--accent)' : 'var(--surface-2)'} stroke="currentColor" strokeWidth="1.5" opacity={!fromLeft ? (isOver ? 0.95 : 0.45) : 1} />
        <line x1="14" y1="2" x2="14" y2="22" stroke="var(--crease)" strokeWidth="1.5" strokeDasharray="2 2" />
        {fromLeft ? (
          <path d={isOver ? 'M7 9 C11 3, 17 3, 21 9' : 'M7 15 C11 21, 17 21, 21 15'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        ) : (
          <path d={isOver ? 'M21 9 C17 3, 11 3, 7 9' : 'M21 15 C17 21, 11 21, 7 15'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        )}
        <circle cx={fromLeft ? 21 : 7} cy={isOver ? 9 : 15} r="2" fill="currentColor" />
      </svg>
    );
  }
  const fromTop = fold.side === 'T';
  return (
    <svg width="28" height="24" viewBox="0 0 28 24" fill="none" aria-hidden="true">
      <rect x="6" y="3" width="16" height="8" rx="2" fill={fromTop ? 'var(--accent)' : 'var(--surface-2)'} stroke="currentColor" strokeWidth="1.5" opacity={fromTop ? (isOver ? 0.95 : 0.45) : 1} />
      <rect x="6" y="13" width="16" height="8" rx="2" fill={!fromTop ? 'var(--accent)' : 'var(--surface-2)'} stroke="currentColor" strokeWidth="1.5" opacity={!fromTop ? (isOver ? 0.95 : 0.45) : 1} />
      <line x1="3" y1="12" x2="25" y2="12" stroke="var(--crease)" strokeWidth="1.5" strokeDasharray="2 2" />
      {fromTop ? (
        <path d={isOver ? 'M14 6 C21 9, 21 15, 14 18' : 'M14 6 C7 9, 7 15, 14 18'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      ) : (
        <path d={isOver ? 'M14 18 C21 15, 21 9, 14 6' : 'M14 18 C7 15, 7 9, 14 6'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      )}
      <circle cx="14" cy={fromTop ? 18 : 6} r="2" fill="currentColor" />
    </svg>
  );
}
