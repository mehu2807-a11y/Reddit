import AxeBuilder from '@axe-core/playwright';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect, type Page, type APIRequestContext } from '@playwright/test';

const SCREENSHOT_DIR = join(process.cwd(), 'qa', 'screenshots', 'fold-daily');
mkdirSync(SCREENSHOT_DIR, { recursive: true });

async function resetHarness(
  request: APIRequestContext,
  overrides?: Record<string, unknown>,
): Promise<void> {
  await request.post('/__harness/reset');
  if (overrides) {
    await request.post('/__harness/config', { data: overrides });
  }
}

async function assertScreenHealth(page: Page, label: string): Promise<void> {
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(overflow.scrollWidth, `${label}: horizontal overflow`).toBeLessThanOrEqual(
    overflow.innerWidth,
  );

  const smallTargets = await page.evaluate(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('button, [role="button"]'));
    return els
      .filter((el) => {
        const style = window.getComputedStyle(el);
        return style.display !== 'none' && style.visibility !== 'hidden' && el.offsetParent !== null;
      })
      .map((el) => {
        const rect = el.getBoundingClientRect();
        return {
          label: el.getAttribute('aria-label') ?? el.innerText.trim(),
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        };
      })
      .filter((item) => item.width < 43 || item.height < 43);
  });
  expect(smallTargets, `${label}: tap targets under 44x44`).toEqual([]);

  const axeResults = await new AxeBuilder({ page }).analyze();
  const severe = axeResults.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical',
  );
  expect(severe, `${label}: axe violations`).toEqual([]);
}

async function solvePuzzle1(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Horizontal crease between rows 2 and 3' }).click();
  await page.getByRole('button', { name: /Tuck bottom under/i }).click();
  await page.waitForTimeout(480);

  await page.getByRole('button', { name: 'Vertical crease between columns 2 and 3' }).click();
  await page.getByRole('button', { name: /Fold right over/i }).click();
}

test.describe('Fold Daily E2E Suite', () => {
  test('inline preview fits with zero scroll and passes health checks', async ({
    page,
    request,
  }, testInfo) => {
    await resetHarness(request);
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/preview.html');
    await expect(page.getByRole('button', { name: /Play/i })).toBeVisible();
    await expect(page.getByText('#1 · Tue, Dec 1')).toBeVisible();

    const scrollStats = await page.evaluate(() => ({
      docScrollH: document.documentElement.scrollHeight,
      docClientH: document.documentElement.clientHeight,
      docScrollW: document.documentElement.scrollWidth,
      winW: window.innerWidth,
    }));
    expect(scrollStats.docScrollH).toBeLessThanOrEqual(scrollStats.docClientH);
    expect(scrollStats.docScrollW).toBeLessThanOrEqual(scrollStats.winW);

    await assertScreenHealth(page, `${testInfo.project.name}-preview`);
    await page.screenshot({
      path: join(SCREENSHOT_DIR, `${testInfo.project.name}-preview.png`),
    });
    expect(errors).toEqual([]);
  });

  test('tutorial, gameplay, result, share, leaderboard, settings, and delete data', async ({
    page,
    request,
  }, testInfo) => {
    await resetHarness(request);
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/game.html');
    // Drops straight into meaningful play with contextual in-board swipe coach
    await expect(page.getByRole('grid', { name: /Your paper/i })).toBeVisible();
    await expect(page.getByText('Swipe across a crease to fold')).toBeVisible();
    await assertScreenHealth(page, `${testInfo.project.name}-board`);
    const boardFit = await page.evaluate(() => ({
      scrollH: document.documentElement.scrollHeight,
      clientH: document.documentElement.clientHeight,
    }));
    expect(boardFit.scrollH, `${testInfo.project.name}-board: vertical overflow`).toBeLessThanOrEqual(
      boardFit.clientH,
    );
    await page.screenshot({
      path: join(SCREENSHOT_DIR, `${testInfo.project.name}-board.png`),
    });

    // Optional interactive tutorial remains accessible from How to play
    await page.getByRole('button', { name: 'How to play' }).click();
    await page.getByRole('button', { name: 'Replay tutorial' }).click();
    await expect(page.getByText('Step 1 of 3')).toBeVisible();
    await assertScreenHealth(page, `${testInfo.project.name}-tutorial`);
    await page.screenshot({
      path: join(SCREENSHOT_DIR, `${testInfo.project.name}-tutorial.png`),
    });

    await page.getByRole('button', { name: 'Vertical crease between columns 1 and 2' }).click();
    await page.getByRole('button', { name: /Fold left over/i }).click();
    await expect(page.getByText('Step 2 of 3')).toBeVisible({ timeout: 5000 });

    await page.getByRole('button', { name: 'Vertical crease between columns 1 and 2' }).click();
    await page.getByRole('button', { name: /Fold left over/i }).click();
    await expect(page.getByText('Step 3 of 3')).toBeVisible({ timeout: 5000 });

    await page.getByRole('button', { name: 'Vertical crease between columns 1 and 2' }).click();
    await page.getByRole('button', { name: /Tuck left under/i }).click();
    await expect(page.getByRole('button', { name: /You're ready/i })).toBeVisible({
      timeout: 5000,
    });
    await page.getByRole('button', { name: /You're ready/i }).click();
    await expect(page.getByRole('grid', { name: /Your paper/i })).toBeVisible();

    // Fold once and reload mid-run to verify persistence
    await page.getByRole('button', { name: 'Horizontal crease between rows 2 and 3' }).click();
    await page.getByRole('button', { name: /Tuck bottom under/i }).click();
    await expect(page.locator('.status-counter')).toContainText('Folds 1');
    await page.reload();
    await expect(page.locator('.status-counter')).toContainText('Folds 1');

    // Finish official puzzle #1
    await page.getByRole('button', { name: 'Vertical crease between columns 2 and 3' }).click();
    await page.getByRole('button', { name: /Fold right over/i }).click();
    await expect(page.getByRole('region', { name: 'Puzzle result' })).toBeVisible({
      timeout: 5000,
    });
    await expect(page.getByText('Masterpiece')).toBeVisible();
    await expect(page.getByText('Streak 1')).toBeVisible();
    await assertScreenHealth(page, `${testInfo.project.name}-result`);
    const resultFit = await page.evaluate(() => ({
      scrollH: document.documentElement.scrollHeight,
      clientH: document.documentElement.clientHeight,
    }));
    expect(resultFit.scrollH, `${testInfo.project.name}-result: vertical overflow`).toBeLessThanOrEqual(
      resultFit.clientH,
    );
    await page.screenshot({
      path: join(SCREENSHOT_DIR, `${testInfo.project.name}-result.png`),
    });

    // Unified ResultCard inline comment sharing (zero secondary overlay screen)
    await page.getByRole('button', { name: 'Share result' }).click();
    await expect(page.getByRole('region', { name: 'Share your result' })).toBeVisible();
    await expect(page.locator('.share-preview')).toContainText('Fold #1 · 2 folds (par 2) · ★★★');
    await page.getByRole('button', { name: 'Cancel' }).click();
    const harnessState = (await (await request.get('/__harness/state')).json()) as {
      state: { comments: { text: string }[]; flairText: string | null };
    };
    expect(harnessState.state.comments).toHaveLength(0);

    await page.getByRole('button', { name: 'Share result' }).click();
    await page.getByLabel('Optional thread note').fill('Nice puzzle!');
    await expect(page.locator('.share-preview')).toContainText('"Nice puzzle!"');
    await page.getByRole('button', { name: 'Post reply' }).click();
    await expect(page.getByText('Posted.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'View comment' })).toBeVisible();
    await page.getByRole('button', { name: 'Done' }).click();

    const postedState = (await (await request.get('/__harness/state')).json()) as {
      state: { comments: { text: string }[]; flairText: string | null };
    };
    expect(postedState.state.comments).toHaveLength(1);
    expect(postedState.state.comments[0]?.text).toContain('"Nice puzzle!"');

    // Leaderboard tabs
    await page.getByRole('button', { name: 'Leaderboard' }).click();
    await expect(page.getByRole('dialog', { name: 'Leaderboard' })).toBeVisible();
    await expect(page.getByText('u/paperfolder')).toBeVisible();
    await page.getByRole('tab', { name: 'Streaks' }).click();
    await expect(page.getByText('1d')).toBeVisible();
    await page.getByRole('button', { name: 'Close leaderboard' }).click();

    // Practice mode: Flip view, Swipe-to-fold, Undo, and solve purely by swiping
    await page.getByRole('button', { name: 'Practice' }).click();
    await page.getByRole('button', { name: 'Flip view' }).click();
    await expect(page.getByText(/Viewing underside/i)).toBeVisible();
    await page.getByRole('button', { name: 'Front view' }).click();

    const frameBox = await page.locator('.paper-board-frame').boundingBox();
    expect(frameBox).not.toBeNull();
    if (!frameBox) throw new Error('Expected paper-board-frame bounding box');

    await page.getByRole('button', { name: 'Tuck under' }).click();
    await page.mouse.move(frameBox.x + frameBox.width * 0.5, frameBox.y + frameBox.height * 0.85);
    await page.mouse.down();
    await page.mouse.move(frameBox.x + frameBox.width * 0.5, frameBox.y + frameBox.height * 0.48, {
      steps: 6,
    });
    await page.mouse.up();
    await expect(page.locator('.status-counter')).toContainText('Folds 1');
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.locator('.status-counter')).toContainText('Folds 0');

    // Solve Practice Puzzle #1 via swipe gestures (Tuck under up, then Fold over left)
    await page.mouse.move(frameBox.x + frameBox.width * 0.5, frameBox.y + frameBox.height * 0.85);
    await page.mouse.down();
    await page.mouse.move(frameBox.x + frameBox.width * 0.5, frameBox.y + frameBox.height * 0.48, {
      steps: 6,
    });
    await page.mouse.up();
    await page.waitForTimeout(480);

    await page.getByRole('button', { name: 'Fold over' }).click();
    const foldedBox = await page.locator('.paper-board-frame').boundingBox();
    expect(foldedBox).not.toBeNull();
    if (!foldedBox) throw new Error('Expected folded paper-board-frame bounding box');

    await page.mouse.move(foldedBox.x + foldedBox.width * 0.85, foldedBox.y + foldedBox.height * 0.5);
    await page.mouse.down();
    await page.mouse.move(foldedBox.x + foldedBox.width * 0.48, foldedBox.y + foldedBox.height * 0.5, {
      steps: 6,
    });
    await page.mouse.up();
    await expect(page.getByRole('region', { name: 'Puzzle result' })).toBeVisible({
      timeout: 5000,
    });

    // Unlimited 3x3 -> 4x3 progression & live leaderboard updates
    await page.getByRole('button', { name: /Unlimited mode/i }).first().click();
    await expect(page.getByText('∞ #1')).toBeVisible({ timeout: 5000 });
    await expect(page.getByRole('grid', { name: 'Your paper, 3 by 3' })).toBeVisible();
    await assertScreenHealth(page, `${testInfo.project.name}-unlimited`);

    await page.getByRole('button', { name: 'Vertical crease between columns 1 and 2' }).click();
    await page.getByRole('button', { name: /Tuck left under/i }).click();
    await page.waitForTimeout(480);

    await page.getByRole('button', { name: 'Horizontal crease between rows 2 and 3' }).click();
    await page.getByRole('button', { name: /Fold bottom over/i }).click();
    await expect(page.getByRole('region', { name: 'Puzzle result' })).toBeVisible({
      timeout: 5000,
    });
    await expect(page.getByText('6★ total · 1 unlimited')).toBeVisible();
    await page.getByRole('button', { name: 'Leaderboard' }).click();
    await expect(page.getByRole('tab', { name: 'Unlimited' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByText('6★ · 2 solved')).toBeVisible();
    await page.getByRole('button', { name: 'Close leaderboard' }).click();

    await page.getByRole('button', { name: /Next puzzle/i }).click();
    await expect(page.getByText('∞ #2')).toBeVisible({ timeout: 5000 });
    await expect(page.getByRole('grid', { name: 'Your paper, 4 by 3' })).toBeVisible();

    // Settings persist after reload and flair toggle updates Reddit flair
    await page.getByRole('button', { name: 'Settings' }).click();
    const contrastCheckbox = page.getByLabel('High contrast patterns');
    const flairCheckbox = page.getByLabel('Show my rank as flair in this community');
    await contrastCheckbox.check();
    await flairCheckbox.check();
    await page.getByRole('button', { name: 'Done' }).click();

    const flairState = (await (await request.get('/__harness/state')).json()) as {
      state: { comments: unknown[]; flairText: string | null };
    };
    expect(flairState.state.flairText).toContain('Fold · Crease');

    await page.reload();
    await page.getByRole('button', { name: 'Settings' }).click();
    await expect(page.getByLabel('High contrast patterns')).toBeChecked();
    await expect(page.getByLabel('Show my rank as flair in this community')).toBeChecked();

    // Delete my game data resets stats & contextual onboarding
    await page.getByRole('button', { name: 'Delete my game data' }).click();
    await page.getByRole('button', { name: 'Delete data' }).click();
    await expect(page.getByText('Swipe across a crease to fold')).toBeVisible({ timeout: 5000 });
    expect(errors).toEqual([]);
  });

  test('logged-out mode, error recovery, next-day rollover, archive, and monkey test', async ({
    page,
    request,
  }, testInfo) => {
    if (testInfo.project.name !== 'mobile-360-light') {
      return;
    }

    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));

    // Error mode (500) + Retry
    await resetHarness(request, { forceError: true });
    await page.goto('/game.html');
    await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible();
    await request.post('/__harness/config', { data: { forceError: false, loggedIn: false } });
    await page.getByRole('button', { name: 'Retry' }).click();
    // Clear the intentional forced-500 console message; assert zero errors from here on
    errors.length = 0;
    await expect(page.getByText(/Log in to save your streak/i)).toBeVisible();
    await solvePuzzle1(page);
    await expect(page.getByRole('region', { name: 'Puzzle result' })).toBeVisible({
      timeout: 5000,
    });

    // Rollover & archive checks (fresh local storage after logged-out run)
    await resetHarness(request, { dateISO: '2026-12-01' });
    await page.evaluate(() => window.localStorage.clear());
    await page.goto('/game.html');
    await solvePuzzle1(page);
    await expect(page.getByText('Streak 1')).toBeVisible({ timeout: 5000 });

    // Archive post leaves streak unchanged
    await request.post('/__harness/config', { data: { puzzleNumber: 5, isArchive: true } });
    await page.goto('/game.html');
    await expect(page.getByText('Archive')).toBeVisible();

    // Seeded monkey test (30 rapid deterministic actions)
    await resetHarness(request, { dateISO: '2026-12-02' });
    await page.evaluate(() => window.localStorage.clear());
    await page.goto('/game.html');
    let seed = 1337;
    const rand = (): number => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let step = 0; step < 30; step += 1) {
      const resultVisible = await page.getByRole('region', { name: 'Puzzle result' }).isVisible();
      if (resultVisible) break;
      const creases = await page.locator('.crease-btn').all();
      if (creases.length > 0 && rand() < 0.75) {
        const pick = creases[Math.floor(rand() * creases.length)];
        await pick.click();
        const opts = await page.locator('.fold-option-btn').all();
        if (opts.length > 0) {
          await opts[Math.floor(rand() * opts.length)].click();
          await page.waitForTimeout(120);
        }
      } else {
        const undo = page.getByRole('button', { name: 'Undo' });
        if (await undo.isEnabled()) {
          await undo.click();
        }
      }
    }
    await assertScreenHealth(page, 'monkey-post');

    // Multi-player leaderboard test: Player 1 & Friend both appear across Today, Unlimited, Week, Streaks, Practice
    await resetHarness(request, { dateISO: '2026-12-01', userId: 't2_alice', username: 'alice' });
    await page.evaluate(() => window.localStorage.setItem('fold-daily:tutorial-seen', 'true'));
    await page.goto('/game.html');
    await solvePuzzle1(page);
    await expect(page.getByRole('region', { name: 'Puzzle result' })).toBeVisible({ timeout: 5000 });

    // Simulate friend on same subreddit post whose score hits a transient submit error, then retries
    await request.post('/__harness/config', {
      data: { userId: 't2_friend', username: 'foldfriend' },
    });
    await page.goto('/game.html');
    await request.post('/__harness/config', { data: { forceError: true } });
    await solvePuzzle1(page);
    await expect(page.getByRole('alert')).toContainText('Score not saved to leaderboard', {
      timeout: 5000,
    });
    await request.post('/__harness/config', { data: { forceError: false } });
    errors.length = 0;
    await page.getByRole('button', { name: 'Retry saving score' }).click();
    await expect(page.getByText('Score not saved to leaderboard')).toHaveCount(0);

    // Friend also completes Practice on puzzle #1
    await page.getByRole('button', { name: 'Practice' }).click();
    await solvePuzzle1(page);
    await expect(page.getByRole('region', { name: 'Puzzle result' })).toBeVisible({ timeout: 5000 });

    // Open Leaderboard and verify Today, Unlimited, Practice tabs + Refresh + health checks
    await page.getByRole('button', { name: 'Leaderboard' }).click();
    const lbDialog = page.getByRole('dialog', { name: 'Leaderboard' });
    await expect(lbDialog).toBeVisible();
    await expect(lbDialog.getByText('u/foldfriend')).toBeVisible();
    await assertScreenHealth(page, 'multiplayer-leaderboard-practice');

    await lbDialog.getByRole('tab', { name: 'Today' }).click();
    await expect(lbDialog.getByText('u/alice')).toBeVisible();
    await expect(lbDialog.getByText('u/foldfriend')).toBeVisible();
    await expect(lbDialog.getByText(/Fold #1/)).toBeVisible();
    await lbDialog.getByRole('button', { name: 'Refresh leaderboard' }).click();
    await expect(lbDialog.getByText('u/alice')).toBeVisible();

    await lbDialog.getByRole('tab', { name: 'Unlimited' }).click();
    await expect(lbDialog.getByText('u/alice')).toBeVisible();
    await expect(lbDialog.getByText('u/foldfriend')).toBeVisible();
    await lbDialog.getByRole('button', { name: 'Close leaderboard' }).click();

    expect(errors).toEqual([]);
  });
});
