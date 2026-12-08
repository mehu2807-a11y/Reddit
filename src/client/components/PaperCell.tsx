import React, { useId } from 'react';
import type { Face } from '../../shared/types';

export interface PaperCellProps {
  readonly color: number;
  readonly up?: Face;
  readonly layers?: number;
  readonly compact?: boolean;
  readonly highContrast?: boolean;
  readonly isGhostTarget?: boolean;
  readonly isGhostSource?: boolean;
  readonly title?: string;
}

const COLOR_NAMES: Readonly<Record<number, string>> = {
  0: 'Coral',
  1: 'Teal',
  2: 'Sun',
  3: 'Ink',
};

export function PaperCell({
  color,
  up = 'F',
  layers = 1,
  compact = false,
  highContrast = false,
  isGhostTarget = false,
  isGhostSource = false,
  title,
}: PaperCellProps): React.JSX.Element {
  const uid = useId().replace(/:/g, '');
  const colorIdx = color >= 0 && color <= 3 ? color : 0;
  const patternOpacity = highContrast ? 0.55 : 0.34;
  const stackExtras = Math.min(Math.max(0, layers - 1), 3);

  return (
    <div
      className={[
        'paper-cell',
        `paper-color-${colorIdx}`,
        up === 'B' ? 'paper-face-back' : 'paper-face-front',
        compact ? 'compact' : '',
        highContrast ? 'high-contrast' : '',
        isGhostTarget ? 'ghost-target' : '',
        isGhostSource ? 'ghost-source' : '',
        stackExtras > 0 ? `stack-${stackExtras}` : '',
      ]
        .filter(Boolean)
        .join(' ')}
      title={title ?? `${COLOR_NAMES[colorIdx] ?? 'Color'} (${up === 'F' ? 'Front' : 'Back'})`}
      aria-hidden="true"
    >
      {/* Color-blind safe pattern + back-side paper grain */}
      <svg className="paper-pattern-svg" viewBox="0 0 44 44" preserveAspectRatio="xMidYMid slice">
        <defs>
          {colorIdx === 0 && (
            <pattern id={`dots-${uid}`} width="11" height="11" patternUnits="userSpaceOnUse">
              <circle cx="5.5" cy="5.5" r="1.75" fill="#922619" fillOpacity={patternOpacity} />
            </pattern>
          )}
          {colorIdx === 1 && (
            <pattern
              id={`stripes-${uid}`}
              width="10"
              height="10"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="10"
                stroke="#0B4F48"
                strokeWidth="2.3"
                strokeOpacity={patternOpacity}
              />
            </pattern>
          )}
          {colorIdx === 3 && (
            <pattern id={`tris-${uid}`} width="14" height="14" patternUnits="userSpaceOnUse">
              <polygon
                points="7,2.5 11,10.5 3,10.5"
                fill="none"
                stroke="#CFD9FC"
                strokeWidth="1.45"
                strokeOpacity={highContrast ? 0.56 : 0.34}
              />
            </pattern>
          )}
          {up === 'B' && (
            <pattern id={`grain-${uid}`} width="8" height="8" patternUnits="userSpaceOnUse">
              <path
                d="M0 4h8M4 0v8"
                stroke="#1B1917"
                strokeWidth="0.65"
                strokeOpacity="0.12"
              />
            </pattern>
          )}
        </defs>

        {colorIdx === 0 && <rect width="44" height="44" fill={`url(#dots-${uid})`} />}
        {colorIdx === 1 && <rect width="44" height="44" fill={`url(#stripes-${uid})`} />}
        {colorIdx === 3 && <rect width="44" height="44" fill={`url(#tris-${uid})`} />}
        {up === 'B' && <rect width="44" height="44" fill={`url(#grain-${uid})`} />}
      </svg>

      {up === 'B' && !compact && <span className="back-corner-mark" aria-hidden="true" />}

      {layers > 1 && !compact && (
        <span className="layer-pill">×{layers}</span>
      )}
    </div>
  );
}
