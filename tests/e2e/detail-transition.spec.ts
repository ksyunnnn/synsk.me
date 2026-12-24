import { expect, test } from '@playwright/test';
import { actAsAuthor } from './support/author';
import { registerProject } from './support/dash';
import { waitForHydration } from './support/note';

/**
 * トップのカードと詳細ページのつなぎの動き（src/app/_top/detail-transition.tsx）。
 * テストは同じ手元の D1 を並行して使う。名前は、ほかのテストと重ならない値にする。
 */

test(
  'トップへ戻る動きの間に押したカードが開く。押している間に動きが終わっても開く（#538）',
  { tag: '@level1' },
  async ({ page, context }) => {
    await actAsAuthor(context);
    const title = 'E2E つなぎの動きの題';
    const { path } = await registerProject(page, {
      organizationName: 'E2E つなぎの動きの組織',
      title,
      isMasked: false,
      onSite: true,
    });
    await page.goto('/dash/activities');
    const toggle = page.getByRole('switch', { name: `${title}をトップに表示する` });
    await waitForHydration(toggle);
    await toggle.click();
    await page.getByRole('button', { name: '確認する' }).click();
    await page.getByRole('button', { name: '反映する' }).click();
    await expect(page.getByRole('status')).toContainText('件の変更を反映しました');

    // 動きを止めたまま押すので、動きの長さと機械の速さに左右されない
    await page.addInitScript(() => {
      addEventListener('pagereveal', (event) => {
        const transition = event.viewTransition;
        transition?.finished.then(() => {
          document.documentElement.dataset.transition = 'finished';
        });
        transition?.ready.then(
          () => {
            document.getAnimations().forEach((animation) => animation.pause());
            document.documentElement.dataset.transition = 'running';
          },
          () => {},
        );
      });
    });
    await page.goto('/');
    const card = page.locator(`.top-field a[data-top-card][href="${path}"]:visible`).first();
    await card.scrollIntoViewIfNeeded();
    const box = await card.boundingBox();
    if (!box) throw new Error('カードが画面に無い');
    const press = () => page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    const html = page.locator('html');
    const goBack = async () => {
      await expect(page).toHaveURL(path);
      await expect(html).toHaveAttribute('data-transition', 'running');
      await page.evaluate(() => history.back());
      await expect(page).toHaveURL('/');
      await expect(html).toHaveAttribute('data-transition', 'running');
    };

    await press();
    await goBack();
    await press();
    await goBack();

    // 押している間に動きが終わる
    await page.mouse.down();
    await page.evaluate(() => document.getAnimations().forEach((animation) => animation.finish()));
    await expect(html).toHaveAttribute('data-transition', 'finished');
    await page.mouse.up();
    await expect(page).toHaveURL(path);
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
  },
);
