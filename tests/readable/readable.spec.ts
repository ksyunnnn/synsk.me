import { expect, test, type Page } from '@playwright/test';

/**
 * 公開ページを、対応するブラウザで視認して操作できるか（docs/BROWSER_SUPPORT.md の「内容と操作」）。
 *
 * `toBeVisible()` は、ぼけた文字も切れた文字も「表示されている」とみなす。画像の比較も使えない。
 * Playwright の WebKit は、撮った画像に backdrop-filter のぼけを描かないことがある。そのため、
 * 読めなくなる条件を直接見る。
 */
async function expectReadable(page: Page) {
  // 開いたときの演出（0.6 秒）が終わるまで待つ
  await page.waitForTimeout(1000);
  const problems = await page.evaluate(() => {
    const found: string[] = [];
    const width = document.documentElement.clientWidth;

    // 古い WebKit の getBoundingClientRect() は、zoom で縮めた要素の位置を、縮める前の座標で返す
    const probe = document.body.appendChild(document.createElement('div'));
    probe.style.cssText = 'position: fixed; width: 100px; zoom: 0.5';
    const ignoresZoom = probe.getBoundingClientRect().width > 75;
    probe.remove();
    const zoomOf = (el: Element | null): number =>
      el ? Number(getComputedStyle(el).zoom || 1) * zoomOf(el.parentElement) : 1;

    for (const el of document.querySelectorAll<HTMLElement>('body *')) {
      const style = getComputedStyle(el);
      const box = el.getBoundingClientRect();
      const text = [...el.childNodes]
        .filter((node) => node.nodeType === Node.TEXT_NODE)
        .map((node) => node.textContent?.trim())
        .join('');

      // 1px の箱は読み上げ専用の文字
      const shown = box.width > 1 && box.height > 1 && style.visibility === 'visible';
      const zoom = ignoresZoom ? zoomOf(el) : 1;
      const isCut = box.left * zoom < -1 || box.right * zoom > width + 1;
      if (shown && (text || el.tagName === 'IMG') && isCut)
        found.push(`左右で切れている: ${text.slice(0, 20) || '画像'}`);

      // ぼけの膜は、読む所をマスクで切り抜いて残す。マスクの指定が無効になると、全面がぼける。ぼけの値は
      // 見ない。Playwright の WebKit 18 は backdrop-filter を読まないが、マスクの無効は同じように起きる
      if (shown && el.style.maskImage && style.maskImage === 'none')
        found.push(`マスクが無効になっている: ${el.style.maskImage.slice(0, 60)}`);
    }
    return found;
  });
  expect(problems).toEqual([]);
}

test('トップを読んで、実績へ移って読める', async ({ page }) => {
  await page.goto('/');
  await expectReadable(page);
  await page.locator('a[href^="/projects/"]:visible').first().click();
  await expect(page).toHaveURL(/\/projects\//);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expectReadable(page);
});

test('note の下まで進むと、直近のアクティビティを読める', async ({ page }) => {
  await page.goto('/notes/lighthouse-note');
  const recent = page.locator('section[aria-label="直近のアクティビティ"]');
  await recent.scrollIntoViewIfNeeded();
  await expect(recent.locator('a[href]:not([href="/activities"])').first()).toBeVisible();
  await expectReadable(page);
});

test('問い合わせを読んで、書ける', async ({ page }) => {
  await page.goto('/contact');
  await expectReadable(page);
  const field = page.locator('textarea').first();
  await field.click();
  await field.fill('相談したいこと');
  await expect(field).toHaveValue('相談したいこと');
  await expectReadable(page);
});

for (const path of ['/about', '/activities', '/privacy', '/notes/lighthouse-note', '/no-such-page'])
  test(`${path} を読める`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('main, h1').first()).toBeVisible();
    await expectReadable(page);
  });
