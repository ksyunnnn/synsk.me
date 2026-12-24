import { expect, test, type Locator, type Page } from '@playwright/test';
import { PROJECT_KIND_LABELS } from '../../src/shared/domain/project-kind';
import { actAsAuthor } from './support/author';
import {
  fillProject,
  organizationInput,
  openVisitor,
  readProjectPath,
  registerProject,
  registerSkill,
  saveEdit,
  siteSwitch,
  tabTo,
  textbox,
  typeDate,
  visit,
} from './support/dash';
import { waitForHydration } from './support/note';
import { PNG_1X1 } from './support/media';

/**
 * オーナーとしての実績の登録・編集・削除と、訪問者の個別のページ（specs/001-career-and-project/
 * spec.md の User Story 1、FR-011・FR-013・FR-014・FR-023・FR-039・FR-042）。
 * 秘匿化は tests/e2e/masking.spec.ts、サイトに載せるかは tests/e2e/site-status.spec.ts が持つ。
 * HTTP の状態コードと D1 の行は結合の検査が持つ。
 *
 * テストは同じ手元の D1 を並行して使う。名前は、ほかのテストと重ならない値にする。
 */

/** 実績の詳細 `detail` で画像を 1 枚足し、`number` 番目の画像として出るまで待つ */
const addImage = async (detail: Locator, number: number) => {
  const file = detail.getByLabel(/画像を足す/);
  await waitForHydration(file);
  await file.setInputFiles({ name: 'e2e.png', mimeType: 'image/png', buffer: PNG_1X1 });
  await detail.getByRole('button', { name: '足す', exact: true }).click();
  await expect(detail.getByRole('img', { name: `画像 ${number}`, exact: true })).toBeVisible();
};

/** 一覧の絞り込みのメニュー `axis` を開き、`option` を選ぶ。選んだ条件の一覧に移るまで待つ */
const chooseFilter = async (page: Page, axis: string, option: string) => {
  const before = page.url();
  await page.getByRole('button', { name: new RegExp(`^${axis}(: |$)`) }).click();
  await page.getByRole('menuitem', { name: option, exact: true }).click();
  await expect(page).not.toHaveURL(before);
};

test(
  '実績を登録・編集・削除でき、削除した実績の訪問者のページは 404 になる',
  { tag: '@level1' },
  async ({ page, context, browser }) => {
    await actAsAuthor(context);
    const { path } = await registerProject(page, {
      organizationName: 'E2E 実績の組織 削除',
      organizationNameMasked: 'E2E 実績の秘匿化した組織 削除',
      title: 'E2E 実績の題 削除',
      titleMasked: 'E2E 実績の秘匿化した題 削除',
    });
    // 既定は、秘匿化する・サイトに載せない（FR-015・FR-044）
    await expect(siteSwitch(page, '秘匿化する')).toBeChecked();
    await expect(siteSwitch(page, 'サイトに載せる')).not.toBeChecked();

    await fillProject(page, { title: 'E2E 実績の直した題 削除', kinds: ['talk'], onSite: true });
    await saveEdit(page);
    await expect(page.getByRole('textbox', { name: '題', exact: true })).toHaveValue(
      'E2E 実績の直した題 削除',
    );
    await expect(
      page.getByRole('button', { name: `${PROJECT_KIND_LABELS.talk}を外す`, exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: `${PROJECT_KIND_LABELS.develop}を外す`, exact: true }),
    ).toHaveCount(0);

    const visitor = await openVisitor(browser);
    expect(await visit(visitor, path)).toBe(200);

    await page.getByRole('link', { name: 'この実績を削除する' }).click();
    await page.getByRole('button', { name: '削除する' }).click();
    await expect(page.getByRole('status')).toHaveText('実績を削除しました');
    await expect(page.getByRole('link', { name: 'E2E 実績の直した題 削除' })).toHaveCount(0);
    expect(await visit(visitor, path)).toBe(404);
    await visitor.close();
  },
);

test(
  'サイトに載せる、秘匿化しない実績は、訪問者のページに実際の題・組織名・種類・期間・スキル・関連 URL で出る',
  { tag: '@level1' },
  async ({ page, context, browser }) => {
    await actAsAuthor(context);
    await registerSkill(page, 'E2E-Skill-実名');
    const { path } = await registerProject(page, {
      organizationName: 'E2E 実績の組織 実名',
      kinds: ['develop'],
      title: 'E2E 実績の題 実名',
      titleMasked: 'E2E 実績の秘匿化した題 実名',
      startedOn: '2022-04-01',
      endedOn: '2023-03-31',
      url: 'https://example.com/e2e-real',
      skills: ['E2E-Skill-実名'],
      isMasked: false,
      onSite: true,
    });

    const visitor = await openVisitor(browser);
    expect(await visit(visitor, path)).toBe(200);
    await expect(visitor).toHaveTitle('E2E 実績の題 実名 | synsk.me');
    await expect(visitor.getByRole('heading', { level: 1 })).toHaveText('E2E 実績の題 実名');
    await expect(
      visitor.getByText(`E2E 実績の組織 実名 · ${PROJECT_KIND_LABELS.develop}`, { exact: true }),
    ).toBeVisible();
    await expect(visitor.getByText('2022-04-01 〜 2023-03-31')).toBeVisible();
    await expect(visitor.getByText('E2E-Skill-実名')).toBeVisible();
    await expect(visitor.getByRole('link', { name: '関連するページ example.com' })).toHaveAttribute(
      'href',
      'https://example.com/e2e-real',
    );
    await expect(visitor.getByText('非公開')).toHaveCount(0);
    await visitor.close();
  },
);

test(
  '秘匿化しない実績の識別子を書き換えると、新しい URL で開け、古い URL は 404 になる',
  { tag: '@level1' },
  async ({ page, context, browser }) => {
    await actAsAuthor(context);
    const { path: oldPath } = await registerProject(page, {
      organizationName: 'E2E 実績の組織 識別子',
      title: 'E2E 実績の題 識別子',
      titleMasked: 'E2E 実績の秘匿化した題 識別子',
      isMasked: false,
      onSite: true,
    });
    // 登録したときの識別子は、題や組織名から推測できない uid（FR-013）
    expect(oldPath).toMatch(
      /^\/projects\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );

    await page.getByRole('textbox', { name: '識別子' }).fill('e2e-renamed-slug');
    await saveEdit(page);
    await readProjectPath(page, '/projects/e2e-renamed-slug');

    const visitor = await openVisitor(browser);
    expect(await visit(visitor, '/projects/e2e-renamed-slug')).toBe(200);
    await expect(visitor.getByRole('heading', { level: 1 })).toHaveText('E2E 実績の題 識別子');
    expect(await visit(visitor, oldPath)).toBe(404);
    await visitor.close();
  },
);

test(
  'ほかの実績と同じ識別子には保存できず、入力が残る',
  { tag: '@level2' },
  async ({ page, context }) => {
    await actAsAuthor(context);
    await registerProject(page, {
      organizationName: 'E2E 実績の組織 重複',
      title: 'E2E 実績の題 重複 1',
      isMasked: false,
    });
    await page.getByRole('textbox', { name: '識別子' }).fill('e2e-taken-slug');
    await saveEdit(page);

    await registerProject(page, {
      organizationName: 'E2E 実績の組織 重複',
      title: 'E2E 実績の題 重複 2',
      isMasked: false,
    });
    await page.getByRole('textbox', { name: '題', exact: true }).fill('E2E 実績の直した題 重複 2');
    await page.getByRole('textbox', { name: '識別子' }).fill('e2e-taken-slug');
    await page.getByRole('button', { name: '保存する' }).click();

    await expect(page.getByRole('alert')).toHaveText('入力を確かめてください');
    await expect(page.getByText('この識別子はほかの実績が使っています')).toBeVisible();
    await expect(page.getByRole('textbox', { name: '題', exact: true })).toHaveValue(
      'E2E 実績の直した題 重複 2',
    );
  },
);

test(
  '入力の誤りは項目ごとに示して保存せず、入力が残る',
  { tag: '@level2' },
  async ({ page, context }) => {
    await actAsAuthor(context);
    await page.goto('/dash/projects/new');
    await fillProject(page, {
      organizationName: 'E2E 実績の組織 誤り',
      title: '',
      startedOn: '2022-04-01',
      endedOn: '2022-03-31',
      url: 'ftp://example.com',
      isMasked: false,
    });
    await page.getByRole('button', { name: '登録する' }).click();

    await expect(page.getByRole('alert')).toHaveText('入力を確かめてください');
    await expect(page.getByText('題を入力してください', { exact: true })).toBeVisible();
    await expect(page.getByText('終わりの日は始まりの日より前にできません')).toBeVisible();
    await expect(
      page.getByText('関連 URL は http か https で始まる URL にしてください'),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/dash\/projects\/new$/);
    await expect(organizationInput(page)).toHaveValue('E2E 実績の組織 誤り');
  },
);

test(
  '同じ実績を 2 つのタブで開くと、後から保存した側は止まり、違う項目を知らせる。続けると直しかけで保存する',
  { tag: '@level2' },
  async ({ page, context }) => {
    await actAsAuthor(context);
    const { editUrl } = await registerProject(page, {
      organizationName: 'E2E 実績の組織 同時',
      title: 'E2E 実績の題 同時',
      isMasked: false,
    });
    const other = await context.newPage();
    await other.goto(editUrl);
    // フォームが動いてから打つ（tests/e2e/dash-operation.spec.ts と同じ）
    await waitForHydration(other.locator('main form').first());

    await page.getByRole('textbox', { name: '題', exact: true }).fill('先に保存した実績の題');
    await saveEdit(page);

    await other.getByRole('textbox', { name: '題', exact: true }).fill('後から保存した実績の題');
    await other.getByRole('button', { name: '保存する' }).click();
    await expect(other.getByRole('alert').filter({ hasText: '違う項目' })).toContainText(
      '違う項目: 題',
    );
    await expect(other.getByRole('textbox', { name: '題', exact: true })).toHaveValue(
      '後から保存した実績の題',
    );

    await other.getByRole('button', { name: '直しかけを続ける' }).click();
    await saveEdit(other);
    await expect(other.getByRole('textbox', { name: '題', exact: true })).toHaveValue(
      '後から保存した実績の題',
    );
  },
);

test(
  '使ったスキルを全部外して保存せずに別の実績を選び、戻ると、外したままになっている',
  { tag: '@level3' },
  async ({ page, context }) => {
    const id = crypto.randomUUID().slice(0, 8);
    const skill = `E2E-Skill-Remove-${id}`;
    const first = `E2E 実績の題 スキルを外す ${id}`;
    const second = `E2E 実績の題 別の実績 ${id}`;
    await actAsAuthor(context);
    await registerSkill(page, skill);
    const { editUrl } = await registerProject(page, {
      organizationName: 'E2E 実績の組織 スキルを外す',
      title: first,
      skills: [skill],
      isMasked: false,
    });
    await registerProject(page, {
      organizationName: 'E2E 実績の組織 スキルを外す',
      title: second,
      isMasked: false,
    });

    await page.goto(editUrl);
    const heading = page.getByRole('region', { name: '選んだ実績' }).getByRole('heading', {
      level: 2,
    });
    await expect(heading).toHaveText(first);
    const remove = page.getByRole('button', { name: `${skill}を外す`, exact: true });
    await waitForHydration(remove);
    await remove.click();
    await expect(remove).toHaveCount(0);

    await page.getByRole('link', { name: second, exact: true }).click();
    await expect(heading).toHaveText(second);
    await page.getByRole('link', { name: first, exact: true }).click();
    await expect(heading).toHaveText(first);
    await expect(remove).toHaveCount(0);
  },
);

test(
  '実績の詳細は、保存のボタンがフォームの外にあっても、欄で Enter か ⌘S（Ctrl+S）を押すと保存できる',
  { tag: '@level3' },
  async ({ page, context }) => {
    await actAsAuthor(context);
    await page.setViewportSize({ width: 1280, height: 800 });
    const skill = `E2E-Skill-Keyboard-${crypto.randomUUID().slice(0, 8)}`;
    await registerSkill(page, skill);
    const { editUrl } = await registerProject(page, {
      organizationName: 'E2E 実績の組織 キーで保存',
      title: 'E2E 実績の題 キーで保存',
      skills: [skill],
      isMasked: false,
    });
    await page.goto(editUrl);
    const title = page.getByRole('textbox', { name: '題', exact: true });
    await waitForHydration(title);
    // 送った Server Action の応答を待つ。登録の後の「保存しました」が画面に残っているため
    const saveWith = async (key: string) => {
      await Promise.all([
        page.waitForResponse((res) => res.request().method() === 'POST'),
        page.keyboard.press(key),
      ]);
      await expect(page.getByRole('status')).toHaveText('保存しました');
    };

    // 1 行の欄は、フォームの外の保存のボタン（`form` 属性）で Enter の送信が働く
    await title.fill('E2E 実績の題 Enter で保存');
    await saveWith('Enter');
    await expect(title).toHaveValue('E2E 実績の題 Enter で保存');

    // トークンの欄も、候補を開いていなければ Enter で送る
    await page.getByRole('combobox', { name: '使ったスキル', exact: true }).focus();
    await saveWith('Enter');

    // 本文は Enter で改行するので、⌘S（Ctrl+S）で送る
    const description = page.getByRole('textbox', { name: '本文', exact: true });
    await description.fill('E2E ⌘S で保存した本文');
    await saveWith('ControlOrMeta+S');
    await page.reload();
    await waitForHydration(description);
    await expect(description).toHaveValue('E2E ⌘S で保存した本文');
  },
);

test(
  'オーナーはキーボードだけで実績を登録・編集・削除できる（constitution V）',
  { tag: '@level1' },
  async ({ page, context, browser }) => {
    await actAsAuthor(context);
    await page.goto('/dash/projects');

    await tabTo(page, page.getByRole('link', { name: '追加', exact: true }));
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/dash\/projects\/new$/);

    await tabTo(page, organizationInput(page));
    await page.keyboard.type('E2E 実績の組織 キーボード');
    // 秘匿化する実績の新しい組織は、秘匿化した組織名が要る
    await tabTo(page, page.getByRole('textbox', { name: '秘匿化した組織名', exact: true }));
    await page.keyboard.type('E2E 実績の秘匿化した組織 キーボード');
    await tabTo(page, page.getByRole('textbox', { name: '題', exact: true }));
    await page.keyboard.type('E2E 実績の題 キーボード');
    await tabTo(page, page.getByRole('textbox', { name: '秘匿化した題', exact: true }));
    await page.keyboard.type('E2E 実績の秘匿化した題 キーボード');
    const startedOn = page.getByRole('textbox', { name: '始まりの日', exact: true });
    await tabTo(page, startedOn);
    await typeDate(page, startedOn, '2021-04-01');
    await tabTo(page, page.getByRole('button', { name: '登録する' }));
    await page.keyboard.press('Enter');
    await expect(page.getByRole('status')).toHaveText('保存しました');

    // Switch は Tab で入り、スペースのキーで切り替える
    await tabTo(page, siteSwitch(page, 'サイトに載せる'));
    await page.keyboard.press('Space');
    await expect(siteSwitch(page, 'サイトに載せる')).toBeChecked();
    await tabTo(page, page.getByRole('textbox', { name: '題', exact: true }));
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.type('E2E 実績の直した題 キーボード');
    await tabTo(page, page.getByRole('button', { name: '保存する' }));
    // 登録の後の「保存しました」が画面に残っているため、送った Server Action の応答を待つ
    await Promise.all([
      page.waitForResponse((res) => res.request().method() === 'POST'),
      page.keyboard.press('Enter'),
    ]);
    await expect(page.getByRole('status')).toHaveText('保存しました');
    await expect(page.getByRole('textbox', { name: '題', exact: true })).toHaveValue(
      'E2E 実績の直した題 キーボード',
    );
    const path = await readProjectPath(page);

    const visitor = await openVisitor(browser);
    expect(await visit(visitor, path)).toBe(200);

    await tabTo(page, page.getByRole('link', { name: 'この実績を削除する' }));
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('実績を削除する');
    await tabTo(page, page.getByRole('button', { name: '削除する' }));
    await page.keyboard.press('Enter');
    await expect(page.getByRole('status')).toHaveText('実績を削除しました');
    await expect(page.getByRole('link', { name: 'E2E 実績の直した題 キーボード' })).toHaveCount(0);
    expect(await visit(visitor, path)).toBe(404);
    await visitor.close();
  },
);

test(
  '一覧を組織で絞り込み、種類と組み合わせられる（issue #330）',
  { tag: '@level3' },
  async ({ page, context }) => {
    await actAsAuthor(context);
    const organization = {
      organizationName: 'E2E 実績の組織 絞り込み',
      organizationNameMasked: 'E2E 実績の秘匿化した組織 絞り込み',
    };
    await registerProject(page, { ...organization, title: 'E2E 実績の題 絞り込み 開発' });
    await registerProject(page, {
      ...organization,
      title: 'E2E 実績の題 絞り込み 登壇',
      kinds: ['talk'],
    });

    await page.goto('/dash/projects');
    await chooseFilter(page, '組織', organization.organizationName);
    await expect(page).toHaveURL(/[?&]org=[0-9a-f]{32}/);
    await expect(
      page.getByText(`2 件・${organization.organizationName}`, { exact: true }),
    ).toBeVisible();

    // 種類を足して絞る。選んだ組織を保つ
    await chooseFilter(page, '種類', PROJECT_KIND_LABELS.talk);
    await expect(page).toHaveURL(/kind=talk&org=[0-9a-f]{32}/);
    await expect(
      page.getByText(`1 件・${organization.organizationName}・${PROJECT_KIND_LABELS.talk}`, {
        exact: true,
      }),
    ).toBeVisible();
    await expect(page.getByRole('link', { name: 'E2E 実績の題 絞り込み 登壇' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'E2E 実績の題 絞り込み 開発' })).toHaveCount(0);
    await expect(
      page.getByRole('button', { name: `組織: ${organization.organizationName}` }),
    ).toBeVisible();

    // 形の違う組織の値では、組織で絞らない
    await page.goto('/dash/projects?kind=talk&org=1');
    await expect(page.getByRole('button', { name: '組織', exact: true })).toBeVisible();
    await expect(
      page.getByRole('button', { name: `種類: ${PROJECT_KIND_LABELS.talk}`, exact: true }),
    ).toBeVisible();
  },
);

test(
  '一覧の札でサイトに載せるかと秘匿化するかが分かり、その 2 つでも絞り込める（issue #330）',
  { tag: '@level3' },
  async ({ page, context }) => {
    await actAsAuthor(context);
    const organization = {
      organizationName: 'E2E 実績の組織 状態',
      organizationNameMasked: 'E2E 実績の秘匿化した組織 状態',
    };
    await registerProject(page, {
      ...organization,
      title: 'E2E 実績の題 状態 載せる',
      onSite: true,
      isMasked: false,
    });
    await registerProject(page, { ...organization, title: 'E2E 実績の題 状態 載せない' });

    await page.goto('/dash/projects');
    // 列は 題・期間・状態。組織と種類は題の下に添える
    const cells = (title: string) =>
      page
        .getByRole('row')
        .filter({ has: page.getByRole('link', { name: title, exact: true }) })
        .getByRole('cell');
    await expect(cells('E2E 実績の題 状態 載せる')).toHaveText([
      new RegExp(
        `^E2E 実績の題 状態 載せる${organization.organizationName}・${PROJECT_KIND_LABELS.develop}`,
      ),
      /^2021-04-01 〜継続中$/,
      'サイトに載せる秘匿化しない',
    ]);
    await expect(cells('E2E 実績の題 状態 載せない')).toHaveText([
      new RegExp(
        `^E2E 実績の題 状態 載せない${organization.organizationName}・${PROJECT_KIND_LABELS.develop}`,
      ),
      /^2021-04-01 〜継続中$/,
      '載せない秘匿化する',
    ]);

    await chooseFilter(page, 'サイト', 'サイトに載せない');
    await chooseFilter(page, '秘匿化', '秘匿化する');
    await expect(page).toHaveURL(/status=draft&masked=true/);
    // 選んでいる条件を件数の横に出す
    await expect(page.getByText(/^\d+ 件・サイトに載せない・秘匿化する$/)).toBeVisible();
    await expect(page.getByRole('link', { name: 'E2E 実績の題 状態 載せない' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'E2E 実績の題 状態 載せる' })).toHaveCount(0);

    // 「すべて」を選ぶと条件が外れる
    await chooseFilter(page, 'サイト', 'すべて');
    await chooseFilter(page, '秘匿化', 'すべて');
    await expect(page).toHaveURL(/\/dash\/projects$/);
    await expect(page.getByRole('link', { name: 'E2E 実績の題 状態 載せる' })).toBeVisible();
  },
);

test(
  '実績の編集の画面で画像を選び、代表画像にして足すと、代表画像の枠と画像の一覧に出る（FR-027・FR-028）',
  { tag: '@level3' },
  async ({ page, context }) => {
    await actAsAuthor(context);
    await registerProject(page, {
      organizationName: 'E2E 画像の組織',
      organizationNameMasked: 'E2E 画像の秘匿化した組織',
      title: 'E2E 画像を足す実績',
    });
    const detail = page.getByRole('region', { name: '選んだ実績' });
    await expect(detail.getByText('代表画像はありません')).toBeVisible();

    // hydration の前に選んだファイルは、画面に伝わらず、チェックボックスが出ない
    const file = detail.getByLabel(/画像を足す/);
    await waitForHydration(file);
    await file.setInputFiles({ name: 'e2e-card.png', mimeType: 'image/png', buffer: PNG_1X1 });
    await detail.getByRole('checkbox', { name: '代表画像にする' }).check();
    await detail.getByRole('button', { name: '足す', exact: true }).click();

    const card = detail.getByRole('img', { name: '代表画像', exact: true });
    await expect(card).toBeVisible();
    // 置き場から読めた画像だけが、幅を持って描かれる
    await expect.poll(() => card.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1);
    await expect(detail.getByRole('img', { name: '画像 1', exact: true })).toBeVisible();
  },
);

test(
  '並べる画像をキーボードで選び、順を変え、代替テキストが無ければ保存を止め、入れれば決めた順で残る（issue #519）',
  { tag: '@level2' },
  async ({ page, context }) => {
    await actAsAuthor(context);
    const { editUrl } = await registerProject(page, {
      organizationName: 'E2E 並べる画像の組織',
      organizationNameMasked: 'E2E 並べる画像の秘匿化した組織',
      title: 'E2E 並べる画像の実績',
    });
    await page.goto(editUrl);
    const detail = page.getByRole('region', { name: '選んだ実績' });
    for (const number of [1, 2]) await addImage(detail, number);

    const list = detail.getByRole('group', { name: '並べる画像' });
    const alt = (number: number) => textbox(page, `画像 ${number}の 代替テキスト`);
    const choose = async (number: number) => {
      await list.getByRole('button', { name: '画像を選ぶ' }).press('Enter');
      const option = page
        .getByRole('dialog', { name: '並べる画像を選ぶ' })
        .getByRole('button', { name: `画像 ${number}`, exact: true });
      // 開くと、残りの最初の画像にフォーカスが移る
      await expect(option).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(alt(number)).toBeFocused();
    };
    await choose(1);
    await page.keyboard.type('E2E の図の 1');
    await choose(2);

    // 端まで動かしても、フォーカスは押したボタンに残る
    const up = list.getByRole('button', { name: '画像 2を上へ' });
    await up.focus();
    await page.keyboard.press('Enter');
    const numbers = () => list.getByRole('listitem').getByRole('img');
    await expect(numbers().first()).toHaveAccessibleName('画像 2');
    await expect(up).toBeFocused();

    await page.getByRole('button', { name: '保存する' }).click();
    await expect(list.getByText('並べる画像の代替テキストを入力してください')).toBeVisible();
    await expect(alt(2)).toBeFocused();
    await expect(alt(1)).toHaveValue('E2E の図の 1');

    await page.keyboard.type('E2E の図の 2');
    await textbox(page, '画像 2の キャプション（無くてもよい）').fill('E2E のキャプション');
    await saveEdit(page);
    await page.goto(editUrl);
    await expect(numbers().first()).toHaveAccessibleName('画像 2');
    await expect(alt(1)).toHaveValue('E2E の図の 1');
    await expect(alt(2)).toHaveValue('E2E の図の 2');
    await expect(textbox(page, '画像 2の キャプション（無くてもよい）')).toHaveValue(
      'E2E のキャプション',
    );
  },
);

test(
  '並べようとした画像が別のタブで消されていたら保存を止め、直しかけを残してその画像だけを外す（issue #519）',
  { tag: '@level2' },
  async ({ page, context }) => {
    await actAsAuthor(context);
    const { editUrl } = await registerProject(page, {
      organizationName: 'E2E 消えた画像の組織',
      organizationNameMasked: 'E2E 消えた画像の秘匿化した組織',
      title: 'E2E 消えた画像の実績',
    });
    await page.goto(editUrl);
    const detail = page.getByRole('region', { name: '選んだ実績' });
    await addImage(detail, 1);
    const list = detail.getByRole('group', { name: '並べる画像' });
    await list.getByRole('button', { name: '画像を選ぶ' }).click();
    await page
      .getByRole('dialog', { name: '並べる画像を選ぶ' })
      .getByRole('button', { name: '画像 1', exact: true })
      .click();
    // 選ぶと、代替テキストの入力にフォーカスが移る。移り終えてから打つ
    const alt = textbox(page, '画像 1の 代替テキスト');
    await expect(alt).toBeFocused();
    await alt.fill('E2E の図');
    const title = page.getByRole('textbox', { name: '題', exact: true });
    await title.fill('E2E 書きかけの題');

    const other = await context.newPage();
    await other.goto(editUrl);
    const menu = other.getByRole('button', { name: '画像 1の操作' });
    await waitForHydration(menu);
    await menu.click();
    await other.getByRole('menuitem', { name: '削除…' }).click();
    await other.getByRole('alertdialog').getByRole('button', { name: '削除する' }).click();
    await expect(other.getByText('画像を削除しました')).toBeVisible();

    await page.getByRole('button', { name: '保存する' }).click();
    await expect(list.getByText('削除された画像があったため、保存していません')).toBeVisible();
    await expect(list.getByRole('listitem')).toHaveCount(0);
    await expect(title).toHaveValue('E2E 書きかけの題');
    await saveEdit(page);
    await expect(title).toHaveValue('E2E 書きかけの題');
  },
);
