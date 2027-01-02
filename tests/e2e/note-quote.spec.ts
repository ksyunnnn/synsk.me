import { expect, test } from '@playwright/test';
import { actAsAuthor } from './support/author';
import { createNote, publishFirstTime, uniqueNoteSlug } from './support/note';

/** サイト内の区画の引用（specs/003-note の FR-052） */
test(
  '訪問者の note に about の区画の引用が元と同じ文字の大きさで出て、リンクで元の区画へ移る。引用元の無い引用は出ない',
  { tag: '@level1' },
  async ({ page, context }) => {
    await actAsAuthor(context);
    const slug = uniqueNoteSlug('quote');
    await createNote(page, {
      slug,
      title: slug,
      body: '引用の前\n\n::quote /about#works\n\n::quote /about#gone\n\n::quote あ\n\n引用の後',
    });
    await expect(
      page.getByRole('region', { name: '本文の表示' }).getByText('引用元が見つかりません'),
    ).toHaveCount(2);
    // 簡易表示を隠していても、欄の下で知らせる
    await page
      .getByRole('group', { name: '本文の見せ方' })
      .getByRole('button', { name: '書く' })
      .click();
    await expect(
      page.getByText('引用元が見つかりません：/about#gone').filter({ visible: true }),
    ).toHaveCount(1);
    await publishFirstTime(page);

    await page.goto(`/notes/${slug}`);
    await expect(page.getByText('引用の後')).toBeVisible();
    await expect(page.getByText('::quote')).toHaveCount(0);
    await expect(page.getByText('引用元が見つかりません')).toHaveCount(0);

    const name = 'フロントエンド開発・リード';
    const looksOf = () =>
      page.getByRole('heading', { name }).evaluate((element) => {
        const { fontSize, lineHeight, marginTop, color } = getComputedStyle(element);
        const list = getComputedStyle(element.closest('ul')!);
        return [fontSize, lineHeight, marginTop, color, list.paddingLeft, list.listStyleType];
      });
    const quoted = await looksOf();

    await page.getByRole('link', { name: 'about から引用' }).click();
    await expect(page).toHaveURL('/about#works');
    await expect(page.getByRole('heading', { name })).toBeInViewport();
    expect(quoted).toEqual(await looksOf());
  },
);
