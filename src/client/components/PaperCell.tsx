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
  0: 'Sindoor',
  1: 'Peacock',
  2: 'Haldi',
  3: 'Ajrakh',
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
  const motifOpacity = highContrast ? 0.96 : compact ? 0.86 : 0.88;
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
      title={title ?? `${COLOR_NAMES[colorIdx] ?? 'Cloth'} (${up === 'F' ? 'Front' : 'Back'})`}
      aria-hidden="true"
    >
      {/* Hand-block printed Indian cotton bedsheet motif + woven back khadi grain */}
      <svg className="paper-pattern-svg" viewBox="0 0 64 64" preserveAspectRatio="xMidYMid slice">
        <defs>
          <pattern id={`cotton-${uid}`} width="8" height="8" patternUnits="userSpaceOnUse">
            <path
              d="M0 2h8M0 6h8M2 0v8M6 0v8"
              stroke="#FFF8EA"
              strokeWidth="0.45"
              strokeOpacity="0.11"
            />
          </pattern>
          {up === 'B' && (
            <pattern id={`grain-${uid}`} width="8" height="8" patternUnits="userSpaceOnUse">
              <path
                d="M0 0L8 8M8 0L0 8"
                stroke="#1B1917"
                strokeWidth="0.7"
                strokeOpacity="0.18"
              />
            </pattern>
          )}
        </defs>

        <rect width="64" height="64" fill={`url(#cotton-${uid})`} />

        {/* 0: Sanganeri Sindoor Paisley & Lotus Medallion */}
        {colorIdx === 0 && (
          <g opacity={motifOpacity}>
            <rect
              x="4"
              y="4"
              width="56"
              height="56"
              fill="none"
              stroke="#FFF3E0"
              strokeWidth="1.2"
              strokeDasharray="3 2.5"
              strokeOpacity="0.58"
            />
            <circle cx="8" cy="8" r="5" fill="#F5B82E" fillOpacity="0.85" />
            <circle cx="56" cy="8" r="5" fill="#F5B82E" fillOpacity="0.85" />
            <circle cx="8" cy="56" r="5" fill="#F5B82E" fillOpacity="0.85" />
            <circle cx="56" cy="56" r="5" fill="#F5B82E" fillOpacity="0.85" />
            <path
              d="M32 13 C41 18, 45 29, 39 39 C35 46, 26 48, 22 42 C18 36, 23 28, 30 27 C34 26, 36 22, 32 13 Z"
              fill="#FFF3E0"
              stroke="#7A1C10"
              strokeWidth="1.4"
            />
            <path
              d="M32 20 C37 24, 38 31, 34 36 C31 40, 26 40, 25 36 C24 32, 29 29, 32 29"
              fill="#F5B82E"
              stroke="#7A1C10"
              strokeWidth="1.1"
            />
            <circle cx="31" cy="34" r="2.6" fill="#7A1C10" />
            <path
              d="M21 20 Q25 14 32 13 Q26 19 25 24 Z"
              fill="#FFF3E0"
              fillOpacity="0.85"
            />
            <circle cx="32" cy="51" r="3" fill="#FFF3E0" />
            <circle cx="15" cy="32" r="2.4" fill="#FFF3E0" />
            <circle cx="49" cy="32" r="2.4" fill="#FFF3E0" />
          </g>
        )}

        {/* 1: Bagru Peacock Teal Diamond Vine Jaal */}
        {colorIdx === 1 && (
          <g opacity={motifOpacity}>
            <path
              d="M32 4 Q48 16 60 32 Q48 48 32 60 Q16 48 4 32 Q16 16 32 4 Z"
              fill="none"
              stroke="#F7F1DC"
              strokeWidth="2.1"
            />
            <path
              d="M0 16 Q16 16 16 0 M48 0 Q48 16 64 16 M0 48 Q16 48 16 64 M48 64 Q48 48 64 48"
              fill="none"
              stroke="#F7F1DC"
              strokeWidth="1.6"
              strokeOpacity="0.8"
            />
            <polygon
              points="32,16 44,32 32,48 20,32"
              fill="#74E3CA"
              fillOpacity="0.32"
              stroke="#F7F1DC"
              strokeWidth="1.5"
            />
            <path
              d="M32 19 C35 25, 35 28, 32 32 C29 28, 29 25, 32 19 Z M32 45 C35 39, 35 36, 32 32 C29 36, 29 39, 32 45 Z M19 32 C25 29, 28 29, 32 32 C28 35, 25 35, 19 32 Z M45 32 C39 29, 36 29, 32 32 C36 35, 39 35, 45 32 Z"
              fill="#FFF7E4"
              stroke="#073F38"
              strokeWidth="1"
            />
            <circle cx="32" cy="32" r="3.4" fill="#E8A91E" stroke="#073F38" strokeWidth="1" />
          </g>
        )}

        {/* 2: Rajasthani Haldi Saffron Bandhani Tie-Dye */}
        {colorIdx === 2 && (
          <g opacity={motifOpacity}>
            <polygon
              points="32,8 56,32 32,56 8,32"
              fill="none"
              stroke="#FFF8DC"
              strokeWidth="1.5"
              strokeDasharray="2.5 3.5"
            />
            {/* Central Bandhani 5-knot rosette */}
            {[
              [32, 32],
              [32, 19],
              [32, 45],
              [19, 32],
              [45, 32],
              [12, 12],
              [52, 12],
              [12, 52],
              [52, 52],
            ].map(([cx, cy], idx) => (
              <g key={idx}>
                <circle
                  cx={cx}
                  cy={cy}
                  r={idx === 0 ? 5.6 : idx < 5 ? 4.4 : 3.8}
                  fill="#FFF8DC"
                  stroke="#924600"
                  strokeWidth="1"
                />
                <circle
                  cx={cx}
                  cy={cy}
                  r={idx === 0 ? 2.4 : 1.8}
                  fill="#B83A1E"
                />
              </g>
            ))}
            <circle cx="32" cy="8" r="2.2" fill="#FFF8DC" />
            <circle cx="32" cy="56" r="2.2" fill="#FFF8DC" />
            <circle cx="8" cy="32" r="2.2" fill="#FFF8DC" />
            <circle cx="56" cy="32" r="2.2" fill="#FFF8DC" />
          </g>
        )}

        {/* 3: Kutch Ajrakh Indigo 8-Point Star Mandala */}
        {colorIdx === 3 && (
          <g opacity={motifOpacity}>
            <rect
              x="4"
              y="4"
              width="56"
              height="56"
              fill="none"
              stroke="#EEF3FF"
              strokeWidth="1.2"
              strokeDasharray="2 3"
              strokeOpacity="0.6"
            />
            <polygon
              points="32,10 38,26 54,32 38,38 32,54 26,38 10,32 26,26"
              fill="#EEF3FF"
              stroke="#121B42"
              strokeWidth="1.2"
            />
            <polygon
              points="16,16 32,23 48,16 41,32 48,48 32,41 16,48 23,32"
              fill="#E36647"
              fillOpacity="0.9"
              stroke="#EEF3FF"
              strokeWidth="1.2"
            />
            <circle cx="32" cy="32" r="6.5" fill="#22346E" stroke="#EEF3FF" strokeWidth="1.4" />
            <circle cx="32" cy="32" r="2.5" fill="#FFF3DC" />
            <circle cx="10" cy="10" r="2.4" fill="#EEF3FF" />
            <circle cx="54" cy="10" r="2.4" fill="#EEF3FF" />
            <circle cx="10" cy="54" r="2.4" fill="#EEF3FF" />
            <circle cx="54" cy="54" r="2.4" fill="#EEF3FF" />
          </g>
        )}

        {up === 'B' && (
          <>
            <rect width="64" height="64" fill="#FFF7E8" fillOpacity="0.24" />
            <rect width="64" height="64" fill={`url(#grain-${uid})`} />
          </>
        )}
      </svg>

      {up === 'B' && !compact && <span className="back-corner-mark" aria-hidden="true" />}

      {layers > 1 && !compact && (
        <span className="layer-pill">×{layers}</span>
      )}
    </div>
  );
}
