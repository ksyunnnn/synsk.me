import { expect, test, type Page } from '@playwright/test';
import { actAsAuthor } from './support/author';
import { waitForHydration } from './support/note';
import { createEmptyLimitedResume, setResumeVisible, textbox, openVisitor } from './support/dash';

/**
 * 問い合わせ画面の、ハイドレーションの後の操作（specs/006-contact）。HTTP の応答と送信の記録は
 * tests/integration/contact.test.ts が確かめる。送り手ごとの上限に掛からないよう、送るのは
 * ファイル全体で 5 回より少なくする
 */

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
    const entry = page.getByRole('link', { name: 'contact' });
    await waitForHydration(entry);
    await entry.press('Enter');
    await expect(page).toHaveURL('/contact?from=%2Fabout');

    await waitForHydration(textbox(page, 'name'));
    await textbox(page, 'name').fill('作り物の名前');
    await textbox(page, 'contact').fill('wrong@example.com');
    await textbox(page, 'body').fill('作り物の内容');
    await page.getByRole('checkbox', { name: 'withPage: about' }).press('Space');
    await page.getByRole('button', { name: 'submit' }).press('Enter');

    const confirm = page.getByRole('alert').filter({ hasText: 'status: confirm' });
    await expect(confirm).toContainText('wrong@example.com');
    await expect(confirm).toBeFocused();
    // 外した対象のページと、書いた値が残る
    await expect(page.getByRole('checkbox')).not.toBeChecked();
    await expect(textbox(page, 'body')).toHaveValue('作り物の内容');

    await textbox(page, 'contact').fill('right@example.com');
    await page.getByRole('button', { name: 'submit' }).press('Enter');
    await expect(confirm).toContainText('right@example.com');
    await page.getByRole('button', { name: 'submit' }).press('Enter');

    await expect(page.getByRole('status')).toBeVisible();
    await expect(page.getByRole('status')).toBeFocused();
    await expect(page.getByRole('status')).toContainText(
      'status: sent / contact: right@example.com',
    );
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
    await waitForHydration(textbox(page, 'body'));
    await textbox(page, 'body').fill('作り物の感想');
    await page.getByRole('radio', { name: 'kind: inquiry' }).check();
    await expect(textbox(page, 'body')).toHaveValue('作り物の感想');
    await page.getByRole('radio', { name: 'kind: feedback' }).check();
    // 自動のプログラムのふるまいを作り、送信を止めさせる
    await page.locator('input[name="website"]').evaluate((input: HTMLInputElement) => {
      input.value = 'https://example.com';
    });
    await page.getByRole('button', { name: 'submit' }).click();

    const failed = page.getByRole('alert').filter({ hasText: 'status: failed' });
    await expect(failed).toBeVisible();
    await expect(page.getByRole('link', { name: 'dm: messenger' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'dm: x' })).toBeVisible();
    await expect(textbox(page, 'body')).toHaveValue('作り物の感想');
    await expect(page.getByRole('radio', { name: 'kind: feedback' })).toBeChecked();

    await page.getByRole('button', { name: 'submit' }).click();
    await expect(page.getByRole('status')).toBeVisible();
    await expect(page.getByRole('link', { name: 'page' })).toHaveAttribute('href', '/lab');
  },
);

test(
  '通信が切れて送れなくても、書いた値が残る。感想から相談に切り替えると、連絡先を確かめる（FR-010・FR-019）',
  { tag: '@level1' },
  async ({ page }) => {
    const operations = await collectOperations(page);
    await page.goto('/contact?from=/lab');
    await waitForHydration(textbox(page, 'body'));
    // 選ぶだけでは、書き始めたことにしない（FR-025）
    await page.getByRole('checkbox').uncheck();
    expect(operations).toEqual([]);
    await textbox(page, 'contact').fill('visitor@example.com');
    await textbox(page, 'body').fill('作り物の感想');
    await page.route(/\/contact/, (route) => route.abort());
    await page.getByRole('button', { name: 'submit' }).click();
    await expect(page.getByRole('alert')).toContainText('status: failed');
    await expect(textbox(page, 'body')).toHaveValue('作り物の感想');

    await page.unroute(/\/contact/);
    await page.getByRole('radio', { name: 'kind: inquiry' }).check();
    await textbox(page, 'name').fill('作り物の名前');
    await page.getByRole('button', { name: 'submit' }).click();
    await expect(page.getByRole('alert')).toContainText('status: confirm');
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
    const entry = visitor.getByRole('link', { name: 'contact' });
    await waitForHydration(entry);
    await entry.click();
    await expect(visitor).toHaveURL('/contact?from=%2Fresume');
    await expect(visitor.getByRole('checkbox', { name: 'withPage: 職務経歴書' })).toBeChecked();
    await expect(visitor.locator('input[name="page"]')).toHaveValue(path);
    await expect(visitor.getByRole('link', { name: 'page' })).toHaveAttribute('href', path);
    expect(operations).toMatchObject([
      { name: 'contact_entry', pageType: 'resume', pagePath: path },
    ]);

    // 読み込み直しても、ページの中のリンクで移った後に読み込み直しても、どの職務経歴書かが残る
    await visitor.reload();
    await expect(visitor.locator('input[name="page"]')).toHaveValue(path);
    const formLink = visitor.getByRole('link', { name: 'form' });
    await waitForHydration(formLink);
    await formLink.click();
    await expect(visitor).toHaveURL('/contact?from=%2Fresume#contact-form');
    await visitor.reload();
    await expect(visitor.locator('input[name="page"]')).toHaveValue(path);
    // 送ろうとした後に読み込み直しても残る
    await waitForHydration(textbox(visitor, 'name'));
    await visitor.getByRole('button', { name: 'submit' }).click();
    await expect(textbox(visitor, 'name')).toHaveAttribute('aria-invalid', 'true');
    await visitor.reload();
    await expect(visitor.locator('input[name="page"]')).toHaveValue(path);

    // 前に来た職務経歴書の経路を残さず、分からないときはトップへ戻す
    await visitor.goto('/contact?from=/resume');
    await waitForHydration(visitor.locator('input[name="name"]'));
    await expect(visitor.locator('input[name="page"]')).toHaveValue('/resume');
    await expect(visitor.getByRole('link', { name: 'page' })).toHaveAttribute('href', '/');
  },
);
