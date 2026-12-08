import { dateISOForPuzzle, puzzleNumberForDate } from '../../shared/date';
import type { FoldStore } from '../store/store';

export interface InternalRedditAdapter {
  submitCustomPost(opts: {
    subredditName: string;
    title: string;
    entry: string;
    postData?: Record<string, string | number | boolean>;
  }): Promise<{ id: string; permalink?: string } | undefined>;
  submitComment(opts: {
    id: string;
    text: string;
    runAs?: 'USER' | 'APP';
  }): Promise<{ id: string; distinguish?: (makeSticky?: boolean) => Promise<void> } | undefined>;
}

export interface InternalContext {
  readonly subredditName?: string;
  readonly store: FoldStore;
  readonly reddit?: InternalRedditAdapter;
}

export async function createDailyPost(context: InternalContext): Promise<{
  postId: string;
  created: boolean;
  puzzleNumber: number;
}> {
  if (!context.subredditName || !context.reddit) {
    throw new Error('Missing subreddit or Reddit API context');
  }

  const now = new Date(context.store.now());
  const n = Math.max(1, puzzleNumberForDate(now));

  const existing = await context.store.getDayPost(n);
  if (existing) {
    return { postId: existing, created: false, puzzleNumber: n };
  }

  const dateISO = dateISOForPuzzle(n);
  const date = new Date(`${dateISO}T00:00:00.000Z`);
  const title = `Fold #${n} · ${new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date)}`;

  const post = await context.reddit.submitCustomPost({
    subredditName: context.subredditName,
    title,
    entry: 'default',
    postData: { puzzleNumber: n, dateISO, isArchive: false },
  });
  if (!post?.id) {
    throw new Error('Reddit did not return a post id');
  }

  await Promise.all([
    context.store.setDayPost(n, post.id),
    context.store.setPostPuzzle(post.id, n),
  ]);

  try {
    const comment = await context.reddit.submitComment({
      id: post.id,
      text: "How many folds did today's sheet take? Reply with your score card or compare lines (no spoilers!).",
      runAs: 'APP',
    });
    if (comment?.id) {
      await context.store.setDaySticky(n, comment.id);
      if (comment.distinguish) {
        try {
          await comment.distinguish(true);
        } catch {
          // Stickying requires mod/app permissions; keep comment ID either way
        }
      }
    }
  } catch (error) {
    console.error(`Fold #${n}: unable to create sticky comment`, error);
  }

  return { postId: post.id, created: true, puzzleNumber: n };
}

export async function createArchivePost(context: InternalContext): Promise<{
  postId: string;
  puzzleNumber: number;
  permalink?: string;
}> {
  if (!context.subredditName || !context.reddit) {
    throw new Error('Missing subreddit or Reddit API context');
  }

  const current = Math.max(1, puzzleNumberForDate(new Date(context.store.now())));
  const n = current === 1 ? 400 : current - 1;
  const dateISO = dateISOForPuzzle(n);

  const post = await context.reddit.submitCustomPost({
    subredditName: context.subredditName,
    title: `Fold Archive · Practice puzzle #${n}`,
    entry: 'default',
    postData: { puzzleNumber: n, dateISO, isArchive: true },
  });

  if (!post?.id) {
    throw new Error('Reddit did not return a post id');
  }

  await context.store.setPostPuzzle(post.id, n);
  return { postId: post.id, puzzleNumber: n, permalink: post.permalink };
}
