import { expect, test } from '@playwright/test';
import { actAsAuthor } from './support/author';
import { textbox } from './support/dash';
import { waitForHydration } from './support/note';

/** 本文の書き方の一覧（specs/003-note の FR-051） */
test(
  '本文の欄から書き方の一覧を開き、コピーして閉じると、ボタンに焦点が戻る',
  { tag: '@level3' },
  async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await actAsAuthor(context);
    await page.goto('/dash/notes/new');
    await waitForHydration(textbox(page, '本文'));

    const trigger = page.getByRole('button', { name: '書き方', exact: true });
    await trigger.click();
    const help = page.getByRole('dialog', { name: '本文の書き方' });
    await help.getByRole('button', { name: '![説明|small](画像のURL) をコピー' }).click();
    await expect(help.getByRole('status')).toHaveText('コピーしました');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      '![説明|small](画像のURL)',
    );
    await expect(help.getByText('::hello-world', { exact: true })).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(help).toHaveCount(0);
    await expect(trigger).toBeFocused();
  },
);
