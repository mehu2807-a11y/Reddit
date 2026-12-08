import { requestExpandedMode } from '@devvit/web/client';
import { formatShortDate } from '../shared/date';
import { origamiTitleForSheet } from '../shared/scoring';
import type { FoldInitData, PaperGrid } from '../shared/types';
import './preview.css';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const CLOTH_NAMES: Readonly<Record<number, string>> = {
  0: 'Sindoor',
  1: 'Peacock',
  2: 'Haldi',
  3: 'Ajrakh',
};

function renderGridSvg(grid: PaperGrid, prefix: string): string {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 1;
  const cells: string[] = [];
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const color = grid[y][x] ?? 0;
      const idx = color >= 0 && color <= 3 ? color : 0;
      const name = CLOTH_NAMES[idx] ?? 'Cloth';
      cells.push(`<span class="mini-cloth-cell tile-${idx}" data-tip="${name}" title="${name}" aria-hidden="true"></span>`);
    }
  }
  return `<div class="mini-cloth-grid" role="img" aria-label="${escapeHtml(prefix)}" style="grid-template-columns:repeat(${cols},minmax(0,1fr));grid-template-rows:repeat(${rows},minmax(0,1fr));aspect-ratio:${cols}/${rows}">${cells.join('')}</div>`;
}

function renderLoading(root: HTMLElement): void {
  root.innerHTML = `
    <main class="preview-card">
      <div class="preview-top"><span class="meta-pill">Fold</span></div>
      <div class="skeleton" aria-hidden="true"></div>
      <button type="button" class="play-btn" disabled>Loading…</button>
    </main>
  `;
}

function renderError(root: HTMLElement, onRetry: () => void): void {
  root.innerHTML = `
    <main class="preview-card">
      <p class="preview-copy">Can't reach the game server. Check your connection.</p>
      <button type="button" class="play-btn" id="fold-retry-btn">Retry</button>
    </main>
  `;
  root.querySelector('#fold-retry-btn')?.addEventListener('click', onRetry);
}

function renderCard(root: HTMLElement, data: FoldInitData): void {
  const shortDate = formatShortDate(data.dateISO);
  const res = data.user.todayResult;
  const inProg = data.user.inProgress;

  let buttonText = 'Play';
  if (data.isArchive) buttonText = 'Play archive';
  else if (res) buttonText = 'See results';
  else if (inProg && inProg.folds > 0) buttonText = 'Continue';

  let description = 'Fold the sheet to match the pattern.';
  if (res) {
    const scorePart =
      res.gaveUp || res.folds === null
        ? 'DNF'
        : `${res.folds} ${res.folds === 1 ? 'fold' : 'folds'} (par ${res.par})`;
    description = `${scorePart} ${res.starString} · Streak ${data.user.streak.current}`;
  }

  const sheetTitle = origamiTitleForSheet(data.puzzleNumber);
  const parts: string[] = [sheetTitle, `${data.puzzle.W}×${data.puzzle.H} · par ${data.par}`];
  if (data.user.loggedIn && data.user.streak.current > 0 && !res) {
    parts.push(`🔥 ${data.user.streak.current}d streak`);
  }
  if (data.user.loggedIn && (data.user.stats?.totalStars ?? 0) > 0) {
    parts.push(`${data.user.stats!.totalStars}★`);
  }
  if (data.community.playersToday >= 10) {
    parts.push(`${data.community.playersToday.toLocaleString()} played`);
  }
  const statsLine = parts.join(' · ');
  const attribution = data.subredditName ? `r/${data.subredditName}` : 'Daily Puzzle';

  root.innerHTML = `
    <main class="preview-card">
      <div class="preview-top">
        <div class="preview-brand">
          <svg class="wordmark" viewBox="0 0 116 36" role="img" aria-label="Fold">
            <text x="2" y="28" font-family="Fraunces, Georgia, serif" font-weight="600" font-size="30" fill="currentColor" letter-spacing="-0.6">Fol</text>
            <g transform="translate(49, 3)">
              <path d="M14 2 V25 H6 C2.5 25 0 22.5 0 19 C0 15.5 2.5 13 6 13 H14" fill="none" stroke="currentColor" stroke-width="3.1" stroke-linecap="square" stroke-linejoin="miter"/>
              <polygon points="14,2 22,9 14,9" fill="var(--accent)"/>
              <polyline points="14,2 14,9 22,9" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="miter"/>
            </g>
          </svg>
        </div>
        <div class="preview-meta-group">
          <span class="meta-pill">#${data.puzzleNumber} · ${escapeHtml(shortDate)} · ${escapeHtml(attribution)}</span>
          ${data.isArchive ? '<span class="archive-badge">Archive</span>' : ''}
        </div>
      </div>

      <div class="preview-boards" role="group" aria-label="Puzzle preview">
        <div class="mini-wrap">
          <span class="mini-label">Target</span>
          ${renderGridSvg(data.puzzle.target, `Target ${data.puzzle.target[0]?.length ?? 1} by ${data.puzzle.target.length}`)}
        </div>
        <div class="preview-fold-divider" aria-hidden="true">
          <svg class="arrow-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter">
            <path d="M19 12H5.5"/>
            <polyline points="11,6.5 5.5,12 11,17.5"/>
          </svg>
        </div>
        <div class="mini-wrap">
          <span class="mini-label">Sheet ${data.puzzle.W}×${data.puzzle.H}</span>
          ${renderGridSvg(data.puzzle.front, `Unfolded paper ${data.puzzle.W} by ${data.puzzle.H}`)}
        </div>
      </div>

      <div class="preview-caption">
        <p class="preview-copy">${escapeHtml(description)}</p>
        <p class="preview-stats">${escapeHtml(statsLine)}</p>
      </div>
      <button type="button" class="play-btn" id="fold-play-btn">${escapeHtml(buttonText)}</button>
    </main>
  `;

  root.querySelector('#fold-play-btn')?.addEventListener('click', (event) => {
    try {
      requestExpandedMode(event as MouseEvent, 'game');
    } catch {
      window.location.href = './game.html';
    }
  });
}

const rootEl = document.getElementById('root')!;

async function loadPreview(): Promise<void> {
  renderLoading(rootEl);
  try {
    const response = await fetch('/api/init');
    const payload = (await response.json()) as { ok: boolean; data?: FoldInitData };
    if (!response.ok || !payload.ok || !payload.data) {
      throw new Error('Failed to load preview');
    }
    renderCard(rootEl, payload.data);
  } catch {
    renderError(rootEl, () => {
      void loadPreview();
    });
  }
}

void loadPreview();
window.addEventListener('focus', () => {
  void loadPreview();
});
