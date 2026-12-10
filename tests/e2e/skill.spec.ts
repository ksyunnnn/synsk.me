import { expect, test, type Page } from '@playwright/test';
import { actAsAuthor } from './support/author';
import { registerProject, registerSkill } from './support/dash';

/**
 * スキルの画面（specs/001-career-and-project/spec.md の User Story 4 の 1〜3、FR-031〜FR-034）。
 * 経験年数の求め方の組み合わせは単体の検査（tests/unit/period-experience.test.ts）が持つ。
 * ここでは、実績の画面でつないだスキルの経験年数が、スキルの画面に届くまでを確かめる。
 *
 * テストは同じ手元の D1 を並行して使う。名前は、ほかのテストと重ならない値にする。
 */

/** スキルの一覧の、名前の行 */
const skillRow = (page: Page, name: string) =>
  page.getByRole('row').filter({ has: page.getByRole('link', { name, exact: true }) });

/** スキルの一覧から、名前で選び、右に編集の項目を開く */
const openSkill = async (page: Page, name: string) => {
  await page.goto('/dash/skills');
  await page.getByRole('link', { name, exact: true }).click();
  await expect(
    page.getByRole('region', { name: '選んだスキル' }).getByRole('heading', { level: 2 }),
  ).toHaveText(name);
};

/** 選んだスキルの、計算で決まる値 */
const skillFact = (page: Page, label: string) =>
  page
    .getByRole('region', { name: '選んだスキル' })
    .getByRole('definition')
    .filter({ has: page.locator(`xpath=preceding-sibling::dt[1][normalize-space()="${label}"]`) });

test('スキルを登録・編集・削除できる', { tag: '@level3' }, async ({ page, context }) => {
  await actAsAuthor(context);
  await registerSkill(page, 'E2E-Skill-Crud');
  await expect(page.getByRole('status')).toHaveText('保存しました');
  await expect(skillRow(page, 'E2E-Skill-Crud')).toBeVisible();

  await openSkill(page, 'E2E-Skill-Crud');
  await page.getByRole('textbox', { name: '名前' }).fill('E2E-Skill-Crud-Renamed');
  await page.getByRole('button', { name: '保存する' }).click();
  await expect(page.getByRole('status')).toHaveText('保存しました');
  await expect(skillRow(page, 'E2E-Skill-Crud-Renamed')).toBeVisible();

  await openSkill(page, 'E2E-Skill-Crud-Renamed');
  await page.getByRole('link', { name: 'このスキルを削除する' }).click();
  await page.getByRole('button', { name: '削除する' }).click();
  await expect(page.getByRole('status')).toHaveText('スキルを削除しました');
  await expect(page.getByRole('link', { name: 'E2E-Skill-Crud-Renamed', exact: true })).toHaveCount(
    0,
  );
});

test(
  '大文字と小文字だけが違う名前のスキルは登録できず、入力が残る',
  { tag: '@level2' },
  async ({ page, context }) => {
    await actAsAuthor(context);
    await registerSkill(page, 'E2E-Skill-Case');

    await page.goto('/dash/skills/new');
    await page.getByRole('textbox', { name: '名前' }).fill('e2e-skill-case');
    await page.getByRole('button', { name: '登録する' }).click();
    await expect(page.getByRole('alert')).toHaveText('入力を確かめてください');
    await expect(
      page.getByText('大文字と小文字だけが違う名前のスキルが、ほかにあります'),
    ).toBeVisible();
    await expect(page.getByRole('textbox', { name: '名前' })).toHaveValue('e2e-skill-case');
  },
);

test(
  '経験年数は、つないだ実績の期間を重なりを除いてつないだ長さで出て、上書きするとその値が出る',
  { tag: '@level3' },
  async ({ page, context }) => {
    await actAsAuthor(context);
    await registerSkill(page, 'E2E-Skill-Years');
    // 2020-04〜2021-03 と 2020-10〜2021-09 をつなぐと 2020-04〜2021-09 の 18 か月
    await registerProject(page, {
      organizationName: 'E2E 経験年数の組織',
      title: 'E2E 経験年数の実績 1',
      startedOn: '2020-04-01',
      endedOn: '2021-03-31',
      skills: ['E2E-Skill-Years'],
      isMasked: false,
    });
    await registerProject(page, {
      organizationName: 'E2E 経験年数の組織',
      title: 'E2E 経験年数の実績 2',
      startedOn: '2020-10-01',
      endedOn: '2021-09-30',
      skills: ['E2E-Skill-Years'],
      isMasked: false,
    });

    await page.goto('/dash/skills');
    const row = skillRow(page, 'E2E-Skill-Years');
    // 列は 名前・経験年数・実績の件数
    await expect(row.getByRole('cell')).toHaveText(['E2E-Skill-Years', '1 年 6 か月', '2 件']);

    await openSkill(page, 'E2E-Skill-Years');
    await page.getByRole('textbox', { name: '年' }).fill('3');
    await page.getByRole('textbox', { name: 'か月' }).fill('2');
    await page.getByRole('button', { name: '保存する' }).click();
    await expect(page.getByRole('status')).toHaveText('保存しました');
    await expect(row.getByRole('cell')).toHaveText([
      'E2E-Skill-Years',
      '3 年 2 か月（上書き）',
      '2 件',
    ]);
    // 実績の期間から求めた値は、上書きしても変わらない
    await expect(skillFact(page, '実績の期間から求めた値')).toHaveText('1 年 6 か月');

    // つながる実績を外しても、保存するまで書き込まない（#403）
    await page.getByRole('button', { name: '「E2E 経験年数の実績 2」を外す' }).click();
    await expect(page.getByRole('group', { name: 'つながる実績 1 件' })).toBeVisible();
    await expect(row.getByRole('cell').nth(2)).toHaveText('2 件');
    await page.getByRole('button', { name: '保存する' }).click();
    await expect(page.getByRole('status')).toHaveText('保存しました');
    await expect(row.getByRole('cell').nth(2)).toHaveText('1 件');
  },
);

test(
  '役割と基盤を選んで保存でき、基盤にされているスキルは役割と基盤を選べない（FR-031）',
  { tag: '@level3' },
  async ({ page, context }) => {
    await actAsAuthor(context);
    await registerSkill(page, 'E2E-Skill-Provider');
    await registerSkill(page, 'E2E-Skill-Product');

    await openSkill(page, 'E2E-Skill-Product');
    await page.getByRole('combobox', { name: '役割' }).selectOption({ label: 'データ' });
    await page.getByRole('combobox', { name: '基盤' }).selectOption({
      label: 'E2E-Skill-Provider',
    });
    await page.getByRole('button', { name: '保存する' }).click();
    await expect(page.getByRole('status')).toHaveText('保存しました');
    // 役割ごとのまとまりの中に出る。役割は見出しで示し、基盤は名前の下に添える
    await expect(skillRow(page, 'E2E-Skill-Product').getByRole('cell')).toHaveText([
      'E2E-Skill-ProductE2E-Skill-Provider',
      '0 年 0 か月',
      '0 件',
    ]);
    await expect(page.getByRole('rowheader', { name: 'データ' })).toBeVisible();
    await expect(page.getByRole('rowheader', { name: '基盤' })).toBeVisible();

    await openSkill(page, 'E2E-Skill-Provider');
    await expect(page.getByRole('combobox', { name: '役割' })).toBeDisabled();
    await expect(page.getByRole('combobox', { name: '基盤' })).toBeDisabled();
    await expect(skillFact(page, 'このスキルを基盤にするスキル')).toContainText(
      'E2E-Skill-Product',
    );
  },
);
