import { expect, test, type Page } from '@playwright/test';
import { actAsAuthor } from './support/author';
import { textbox } from './support/dash';
import { PNG_1X1 } from './support/media';
import { createNote, saveNote, toastOf, uniqueNoteSlug, waitForHydration } from './support/note';

/**
 * note の編集の画面で、表示を見ながら書き、画像を入れ、公開の前に確かめる（#575）
 */

const LONG_BODY = Array.from({ length: 60 }, (_, i) => `E2E の段落 ${i}`).join('\n\n');

/** 本文の欄の、画面の中の位置・送った量・カーソル */
const positionOf = (page: Page) =>
  textbox(page, '本文').evaluate((element: HTMLTextAreaElement) => ({
    top: Math.round(element.getBoundingClientRect().top),
    scrollTop: Math.round(element.scrollTop),
    selection: [element.selectionStart, element.selectionEnd],
  }));

const image = (name: string) => ({ name, mimeType: 'image/png', buffer: PNG_1X1 });

test(
  '保存していない変更があるまま公開しようとすると止まり、編集に戻れる。入力は残る',
  { tag: '@level2' },
  async ({ page, context }) => {
    await actAsAuthor(context);
    await createNote(page, { slug: uniqueNoteSlug('unsaved-publish'), title: 'E2E 未保存の公開' });
    await textbox(page, '本文').fill('E2E まだ保存していない本文');
    await page.getByRole('button', { name: '最も新しい版を公開する' }).click();
    await page
      .getByRole('alertdialog', { name: '保存していない変更があります' })
      .getByRole('button', { name: '編集に戻る' })
      .click();
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: '状態: 下書き' })).toBeVisible();
    await expect(textbox(page, '本文')).toHaveValue('E2E まだ保存していない本文');
  },
);

test(
  '書いた本文と入れた画像が横の表示に出て、保存しても位置・カーソル・見せ方が変わらない',
  { tag: '@level3' },
  async ({ page, context }) => {
    await actAsAuthor(context);
    await createNote(page, { slug: uniqueNoteSlug('live'), title: 'E2E 表示を見ながら書く' });
    const live = page.getByRole('region', { name: '本文の表示' });
    await textbox(page, '本文').fill(`## E2E の見出し\n\n${LONG_BODY}\n\n`);
    await expect(live.getByRole('heading', { name: 'E2E の見出し' })).toBeVisible();

    await textbox(page, '本文').press('ControlOrMeta+End');
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: '画像を入れる' }).click();
    await (await chooser).setFiles(image('live.png'));
    await expect(textbox(page, '本文')).toHaveValue(/E2E の段落 59\n\n!\[[^\]]*\]\(media:/);
    await expect(live.locator('img')).toHaveCount(1);

    await textbox(page, '本文').evaluate((element: HTMLTextAreaElement) => {
      element.scrollIntoView({ block: 'center' });
      element.setSelectionRange(100, 105);
      element.scrollTop = 200;
      element.focus({ preventScroll: true });
    });
    const before = await positionOf(page);
    // ボタンを押すと、画面の外にあるボタンまで Playwright が画面を送る。位置を動かさずに送る
    await textbox(page, '本文').evaluate((element: HTMLTextAreaElement) =>
      element.form?.requestSubmit(),
    );
    await expect(toastOf(page)).toContainText('保存しました');
    await expect.poll(() => positionOf(page)).toEqual(before);
    await expect(textbox(page, '本文')).toBeFocused();

    await page.getByRole('button', { name: '書く', exact: true }).click();
    await expect(live).toBeHidden();
    await saveNote(page);
    await expect(live).toBeHidden();
  },
);

test(
  '画像を足し、代表画像にしても、保存していない本文が残る。知らせは再読み込みで出ない',
  { tag: '@level3' },
  async ({ page, context }) => {
    await actAsAuthor(context);
    await createNote(page, { slug: uniqueNoteSlug('media'), title: 'E2E 画像の区画' });
    await textbox(page, '本文').fill('E2E 画像の前に書いた本文');
    const media = page.getByRole('region', { name: '画像', exact: true });
    await media.getByLabel(/画像を足す/).setInputFiles(image('card.png'));
    await media.getByRole('button', { name: '足す', exact: true }).click();
    await expect(toastOf(page)).toContainText('画像を足しました');

    await media.getByRole('button', { name: '設定', exact: true }).click();
    await page.getByRole('dialog', { name: '代表画像にする画像を選ぶ' }).getByRole('img').click();
    await expect(toastOf(page)).toContainText('代表画像を変えました');
    await expect(media.getByRole('img', { name: '代表画像' })).toBeVisible();
    await expect(textbox(page, '本文')).toHaveValue('E2E 画像の前に書いた本文');

    await page.reload();
    await expect(media.getByRole('img', { name: '代表画像' })).toBeVisible();
    await expect(textbox(page, '本文')).toHaveValue('E2E 画像の前に書いた本文');
    // 知らせは画面の JavaScript が動いた後に出るので、動くのを待ってから確かめる
    await waitForHydration(textbox(page, '本文'));
    await expect(toastOf(page)).toBeEmpty();
  },
);
