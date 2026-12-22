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

/** 欄の名前と、ボタン・案内の言葉（src/features/contact/components/contact-copy.ts） */
const FIELD = { body: '話したいこと', name: '名前', contact: '連絡先' };
const send = (page: Page) => page.locator('#contact-send');
const confirmAlert = (page: Page) => page.getByRole('alert').filter({ hasText: '返事は、' });
const failedAlert = (page: Page) =>
  page.getByRole('alert').filter({ hasText: 'うまく送れませんでした。' });

test(
  '相談は、キーボードだけで連絡先を確かめ、直してから送り終えられる（FR-010・FR-018・FR-025・SC-007）',
  { tag: '@level1' },
  async ({ page }) => {
    const operations = await collectOperations(page);
    await page.goto('/about');
    // サイト名に続くパンくずが、今いるページを読み上げにも伝える
    await expect(
      page.getByRole('navigation', { name: 'パンくず' }).getByText('about'),
    ).toHaveAttribute('aria-current', 'page');
    const entry = page.getByRole('link', { name: 'contact' });
    await waitForHydration(entry);
    await entry.press('Enter');
    await expect(page).toHaveURL('/contact?from=%2Fabout');

    // マウスで操作する広い画面では、開いたときに本文の欄へ入る。開いただけでは、フォームを選んだと数えない
    await waitForHydration(textbox(page, FIELD.name));
    await expect(textbox(page, FIELD.body)).toBeFocused();
    // 英字で打つ。Playwright は日本語の文字を、キーを押さずに入れる
    await textbox(page, FIELD.body).pressSequentially('note');
    await textbox(page, FIELD.name).fill('作り物の名前');
    await textbox(page, FIELD.contact).fill('wrong@example.com');
    // 読んでいたページを外すと、同じ場所の「戻す」へフォーカスが移る
    await page.getByRole('button', { name: '「about」を外す' }).press('Enter');
    await expect(page.getByRole('button', { name: '読んでいたページを戻す' })).toBeFocused();
    await send(page).press('Enter');

    await expect(confirmAlert(page)).toContainText('wrong@example.com');
    await expect(send(page)).toBeFocused();
    // 外した対象のページと、書いた値が残る
    await expect(page.getByRole('button', { name: '読んでいたページを戻す' })).toBeVisible();
    await expect(textbox(page, FIELD.body)).toHaveValue('note');

    await textbox(page, FIELD.contact).fill('right@example.com');
    await send(page).press('Enter');
    await expect(confirmAlert(page)).toContainText('right@example.com');
    await send(page).press('Enter');

    await expect(page.getByRole('status')).toContainText('届きました。');
    await expect(page.getByRole('status')).toContainText('right@example.com');
    expect(operations.map(({ name }) => name)).toEqual([
      'contact_entry',
      'contact_select_form',
      'contact_start',
      'contact_sent',
    ]);
    expect(JSON.stringify(operations)).not.toContain('作り物');
  },
);

test(
  '送れなかったとき、書いた値が残り、DM を案内する（FR-003・FR-019）',
  { tag: '@level1' },
  async ({ page }) => {
    await page.goto('/contact?from=/lab');
    await waitForHydration(textbox(page, FIELD.body));
    await textbox(page, FIELD.body).fill('作り物の感想');
    // 自動のプログラムのふるまいを作り、送信を止めさせる
    await page.locator('input[name="website"]').evaluate((input: HTMLInputElement) => {
      input.value = 'https://example.com';
    });
    await send(page).click();

    await expect(failedAlert(page)).toBeVisible();
    await expect(failedAlert(page).getByRole('link', { name: 'Messenger' })).toBeVisible();
    await expect(failedAlert(page).getByRole('link', { name: 'Twitter' })).toBeVisible();
    await expect(textbox(page, FIELD.body)).toHaveValue('作り物の感想');

    await send(page).click();
    await expect(page.getByRole('status')).toContainText('届きました。');
    await expect(page.getByRole('link', { name: '読んでいたページへ戻る' })).toHaveAttribute(
      'href',
      '/lab',
    );
  },
);

test(
  '通信が切れて送れなくても、書いた値が残る。連絡先を書くと、送る前に連絡先を確かめる（FR-010・FR-019）',
  { tag: '@level1' },
  async ({ page }) => {
    const operations = await collectOperations(page);
    await page.goto('/contact?from=/lab');
    await waitForHydration(textbox(page, FIELD.body));
    // 開いて本文の欄にフォーカスが入っただけでは、何も数えない（FR-025）
    await expect(textbox(page, FIELD.body)).toBeFocused();
    expect(operations).toEqual([]);
    await textbox(page, FIELD.body).fill('作り物の感想');
    await page.route(/\/contact/, (route) => route.abort());
    await send(page).click();
    await expect(failedAlert(page)).toBeVisible();
    await expect(textbox(page, FIELD.body)).toHaveValue('作り物の感想');

    await page.unroute(/\/contact/);
    await textbox(page, FIELD.contact).fill('visitor@example.com');
    await send(page).click();
    await expect(confirmAlert(page)).toContainText('visitor@example.com');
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
    const pageCard = visitor.getByRole('region', { name: '読んでいたページ' });
    await expect(pageCard.getByRole('link', { name: /職務経歴書/ })).toHaveAttribute('href', path);
    await expect(visitor.locator('input[name="page"]')).toHaveValue(path);
    expect(operations).toMatchObject([
      { name: 'contact_entry', pageType: 'resume', pagePath: path },
    ]);

    // 読み込み直しても、どの職務経歴書かが残る
    await visitor.reload();
    await expect(visitor.locator('input[name="page"]')).toHaveValue(path);
    // 送ろうとした後に読み込み直しても残る
    await waitForHydration(textbox(visitor, FIELD.body));
    await send(visitor).click();
    await expect(textbox(visitor, FIELD.body)).toHaveAttribute('aria-invalid', 'true');
    await visitor.reload();
    await expect(visitor.locator('input[name="page"]')).toHaveValue(path);

    // 前に来た職務経歴書の経路を残さず、分からないときはページへのリンクを出さない
    await visitor.goto('/contact?from=/resume');
    await waitForHydration(visitor.locator('input[name="name"]'));
    await expect(visitor.locator('input[name="page"]')).toHaveValue('/resume');
    await expect(
      visitor.getByRole('region', { name: '読んでいたページ' }).getByRole('link'),
    ).toHaveCount(0);
  },
);
