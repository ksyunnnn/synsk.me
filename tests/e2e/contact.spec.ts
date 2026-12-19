import { expect, test, type Page } from '@playwright/test';
import { actAsAuthor } from './support/author';
import { waitForHydration } from './support/note';
import { createEmptyLimitedResume, setResumeVisible, textbox, openVisitor } from './support/dash';

/**
 * 問い合わせ画面の、ハイドレーションの後の操作（specs/006-contact）。HTTP の応答と送信の記録は
 * tests/integration/contact.test.ts が確かめる。送り手ごとの上限に掛からないよう、送るのは
 * ファイル全体で 5 回より少なくする
 */

/** 問い合わせ画面の欄。ラベルの後ろに「（必須）」か「（任意）」が付く */
const field = (page: Page, label: '名前' | '連絡先' | '内容') =>
  page.getByRole('textbox', { name: new RegExp(`^${label}`) });

/** 操作の記録（FR-025）を、ページを移っても集める */
const collectOperations = async (page: Page) => {
  const operations: { name: string; pageType: string | null; pagePath: string | null }[] = [];
  await page.exposeFunction('reportOperation', (detail: (typeof operations)[number]) => {
    operations.push(detail);
  });
  await page.addInitScript(() => {
    window.addEventListener('synsk:contact-operation', (event) => {
      (window as unknown as { reportOperation: (detail: unknown) => void }).reportOperation(
        (event as CustomEvent).detail,
      );
    });
  });
  return operations;
};

test(
  '相談は、キーボードだけで連絡先を確かめ、直してから送り終えられる（FR-010・FR-018・FR-025・SC-007）',
  { tag: '@level1' },
  async ({ page }) => {
    const operations = await collectOperations(page);
    await page.goto('/about');
    const entry = page.getByRole('link', { name: '声をかける' });
    await waitForHydration(entry);
    await entry.press('Enter');
    await expect(page).toHaveURL('/contact?from=%2Fabout');

    await waitForHydration(field(page, '名前'));
    await field(page, '名前').fill('作り物の名前');
    await field(page, '連絡先').fill('wrong@example.com');
    await field(page, '内容').fill('作り物の内容');
    await page.getByRole('checkbox', { name: '『about』について' }).press('Space');
    await page.getByRole('button', { name: '送る', exact: true }).press('Enter');

    const confirm = page.getByRole('alert').filter({ hasText: 'この連絡先で合っていますか' });
    await expect(confirm).toContainText('wrong@example.com');
    await expect(confirm).toBeFocused();
    // 外した対象のページと、書いた値が残る
    await expect(page.getByRole('checkbox')).not.toBeChecked();
    await expect(field(page, '内容')).toHaveValue('作り物の内容');

    await field(page, '連絡先').fill('right@example.com');
    await page.getByRole('button', { name: 'この連絡先で送る' }).press('Enter');
    await expect(confirm).toContainText('right@example.com');
    await page.getByRole('button', { name: 'この連絡先で送る' }).press('Enter');

    await expect(page.getByRole('heading', { name: '届きました' })).toBeVisible();
    await expect(page.getByRole('status')).toBeFocused();
    await expect(page.getByRole('status')).toContainText('right@example.com に返信します');
    expect(operations.map(({ name }) => name)).toEqual([
      'contact_entry',
      'contact_start',
      'contact_sent',
    ]);
    expect(JSON.stringify(operations)).not.toContain('作り物');
  },
);

test(
  '送れなかったとき、書いた値と選んだ種類が残り、DM を案内する（FR-003・FR-019）',
  { tag: '@level1' },
  async ({ page }) => {
    await page.goto('/contact?from=/lab');
    await waitForHydration(field(page, '内容'));
    await field(page, '内容').fill('作り物の感想');
    await page.getByRole('radio', { name: '相談' }).check();
    await expect(field(page, '内容')).toHaveValue('作り物の感想');
    await page.getByRole('radio', { name: '感想' }).check();
    // 自動のプログラムのふるまいを作り、送信を止めさせる
    await page.locator('input[name="website"]').evaluate((input: HTMLInputElement) => {
      input.value = 'https://example.com';
    });
    await page.getByRole('button', { name: '送る', exact: true }).click();

    const failed = page.getByRole('alert').filter({ hasText: '送れませんでした' });
    await expect(failed.getByRole('link', { name: 'Facebook メッセンジャー' })).toBeVisible();
    await expect(failed.getByRole('link', { name: 'X', exact: true })).toBeVisible();
    await expect(field(page, '内容')).toHaveValue('作り物の感想');
    await expect(page.getByRole('radio', { name: '感想' })).toBeChecked();

    await page.getByRole('button', { name: 'もう一度送る' }).click();
    await expect(page.getByRole('heading', { name: '届きました' })).toBeVisible();
    await expect(page.getByRole('link', { name: '見ていたページへ戻る' })).toHaveAttribute(
      'href',
      '/lab',
    );
  },
);

test(
  '職務経歴書から来ると、識別子は URL に出ず、送る値にだけ入る（FR-016・SC-006）',
  { tag: '@level1' },
  async ({ page, context, browser }) => {
    await actAsAuthor(context);
    await createEmptyLimitedResume(page, 'E2E 問い合わせの職務経歴書');
    const url = await textbox(page, '限定公開用の URL').inputValue();
    await setResumeVisible(page, true);
    const path = new URL(url).pathname;

    const visitor = await openVisitor(browser);
    const operations = await collectOperations(visitor);
    await visitor.goto(path);
    const entry = visitor.getByRole('link', { name: '非公開の内容を相談する' });
    await waitForHydration(entry);
    await entry.click();
    await expect(visitor).toHaveURL('/contact?from=%2Fresume');
    await expect(visitor.getByRole('checkbox', { name: '『職務経歴書』について' })).toBeChecked();
    await expect(visitor.locator('input[name="page"]')).toHaveValue(path);
    expect(operations).toMatchObject([
      { name: 'contact_entry', pageType: 'resume', pagePath: path },
    ]);
  },
);
