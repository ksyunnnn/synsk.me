import { expect, test } from '@playwright/test';
import { actAsAuthor } from './support/author';
import { textbox } from './support/dash';
import { createNote, uniqueNoteSlug, waitForHydration } from './support/note';

/**
 * X の投稿の埋め込み（specs/003-note の FR-049）。X へ通信せず、`widgets.js` を作り物に差し替える。
 * 訪問者のページと編集の画面の簡易表示は同じ部品で描くため、簡易表示で確かめる
 */

const SCRIPT = 'https://platform.x.com/widgets.js';
const POST_URL = 'https://x.com/sample/status/2138940527391522935?s=20';
const GONE_URL = 'https://x.com/sample/status/404';
const BODY = `${POST_URL}\n\n${GONE_URL}`;

/** 呼ばれた回数を数え、ID が 404 の投稿は消えた投稿として何も返さない */
const FAKE_WIDGETS = `
  window.created = [];
  window.twttr.widgets = {
    createTweet: async function (id, target) {
      // 本物と同じく、取り出して呼ぶと失敗する
      if (this !== window.twttr.widgets) throw new TypeError('this');
      window.created.push(id);
      if (id === '404') return undefined;
      const post = document.createElement('p');
      post.textContent = '投稿 ' + id;
      target.append(post);
      return post;
    },
  };
  window.twttr._e.forEach((callback) => callback());
`;

test(
  'X の投稿の URL は投稿を埋め込み、続きを書いても読み直さず、消えた投稿はリンクで出す',
  { tag: '@level3' },
  async ({ page, context }) => {
    await actAsAuthor(context);
    await page.route(SCRIPT, (route) =>
      route.fulfill({ contentType: 'text/javascript', body: FAKE_WIDGETS }),
    );
    const slug = uniqueNoteSlug('x-post');
    await createNote(page, { slug, title: slug, body: BODY });

    const preview = page.getByRole('region', { name: '本文の表示' });
    await expect(preview.getByText('投稿 2138940527391522935')).toBeVisible();
    await expect(preview.getByRole('link', { name: POST_URL })).toHaveCount(0);
    await expect(preview.getByRole('link', { name: GONE_URL })).toBeVisible();

    const created = () =>
      page.evaluate(() => (window as unknown as { created: string[] }).created.length);
    const before = await created();
    const body = textbox(page, '本文');
    await body.fill(`${BODY}\n\n続きの文`);
    await expect(preview.getByText('続きの文')).toBeVisible();
    await expect(preview.getByText('投稿 2138940527391522935')).toBeVisible();
    expect(await created()).toBe(before);
  },
);

test(
  'X のスクリプトを読めなければ、投稿の URL はリンクのまま出る',
  { tag: '@level3' },
  async ({ page, context }) => {
    await actAsAuthor(context);
    await page.route(SCRIPT, (route) => route.abort());
    const slug = uniqueNoteSlug('x-post-failed');
    const failed = page.waitForEvent('requestfailed', (request) => request.url() === SCRIPT);
    await page.goto('/dash/notes/new');
    await waitForHydration(textbox(page, '本文'));
    await textbox(page, '識別子').fill(slug);
    await textbox(page, '本文').fill(POST_URL);
    await failed;
    await expect(
      page.getByRole('region', { name: '本文の表示' }).getByRole('link', { name: POST_URL }),
    ).toBeVisible();
  },
);
