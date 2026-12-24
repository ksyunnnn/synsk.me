import { env, applyD1Migrations } from 'cloudflare:test';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createD1ProjectRepository } from '@/features/project/server/d1-project-repository';
import {
  deleteCareerAndProjectRows,
  insertOrganization,
  insertProject,
  insertSkill,
  linkProjectSkill,
} from '../support/career-and-project-rows';
import { insertResume, insertResumeProject } from '../support/resume-rows';
import { aProjectContent as content } from '../support/project-values';

/**
 * `ProjectRepository` の D1 の実装を、本番と同じ `migrations/` を当てた D1 で確かめる
 * （specs/001-career-and-project/spec.md の FR-011・FR-013・FR-042、research.md の R7・R8）。
 * 訪問者向けの取り出しで隠す列を読まないことは tests/workers/project-masking.test.ts が持つ。
 */

const projects = createD1ProjectRepository(env.DB);

const OPENED_AT = '2026-11-01T00:00:00.000Z';
const NOW = '2026-11-04T00:00:00.000Z';

const register = async (overrides: Parameters<typeof content>[0] = {}) => {
  const result = await projects.register(content(overrides));
  if (!result.ok) throw new Error(`実績を登録できなかった: ${result.reason}`);
  return result.id;
};

const readProjectRow = (id: number) =>
  env.DB.prepare('SELECT * FROM project WHERE id = ?').bind(id).first();

/** 開いたときの更新日時を決めた値にする。トリガが別の値で上書きしない形で書く */
const setUpdatedAt = (id: number, updatedAt: string) =>
  env.DB.prepare('UPDATE project SET updated_at = ? WHERE id = ?').bind(updatedAt, id).run();

beforeAll(async () => {
  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
});

beforeEach(async () => {
  await env.DB.batch([
    env.DB.prepare('DELETE FROM resume_project'),
    env.DB.prepare('DELETE FROM resume'),
  ]);
  await deleteCareerAndProjectRows(env.DB);
});

describe('register', () => {
  it('組織が無ければ作り、実績を登録する', async () => {
    const id = await register();
    expect(await projects.findForEdit(id)).toMatchObject({
      title: '作り物の受託開発',
      isMasked: true,
      organization: { name: '作り物株式会社', nameMasked: 'ある会社' },
      period: { startedOn: '2021-04-01', endedOn: null },
    });
  });

  it('同じ組織名の組織を使い、2 つ目を作らない（FR-003）', async () => {
    const orgId = await insertOrganization(env.DB, { name: '作り物株式会社' });
    const id = await register();
    expect((await projects.findForEdit(id))?.organization.id).toBe(orgId);
  });

  it('同じ識別子の実績を登録しない（FR-013）', async () => {
    await register({ slug: 'same-slug' });
    expect(await projects.register(content({ slug: 'same-slug' }))).toEqual({
      ok: false,
      reason: 'slug-taken',
    });
    expect(
      (await env.DB.prepare('SELECT count(*) AS n FROM project').first<{ n: number }>())?.n,
    ).toBe(1);
  });

  it('秘匿化する実績は、秘匿化した組織名の無い組織を指して登録しない（FR-001）', async () => {
    await insertOrganization(env.DB, { name: '作り物株式会社', nameMasked: null });
    expect(await projects.register(content({ organizationNameMasked: null }))).toEqual({
      ok: false,
      reason: 'masked-name-required',
    });
  });

  it('秘匿化しない実績は、秘匿化した組織名の無い組織を指して登録できる', async () => {
    const id = await register({ isMasked: false, organizationNameMasked: null });
    expect((await projects.findForEdit(id))?.organization.nameMasked).toBeNull();
  });
});

describe('担当（FR-047）', () => {
  it('登録した担当を持ち、編集で入れ直し、実績を消すと一緒に消える', async () => {
    const id = await register({ responsibilities: ['design', 'lead'] });
    expect((await projects.findForEdit(id))?.responsibilities).toEqual(['design', 'lead']);
    await setUpdatedAt(id, OPENED_AT);
    expect(
      await projects.edit(id, content({ responsibilities: ['backend'] }), {
        openedUpdatedAt: OPENED_AT,
        now: NOW,
      }),
    ).toEqual({ ok: true });
    expect((await projects.findForEdit(id))?.responsibilities).toEqual(['backend']);
    expect((await projects.delete(id)).ok).toBe(true);
  });

  it('先に書き換えられていたら、担当を変えない（FR-042）', async () => {
    const id = await register({ responsibilities: ['design'] });
    await setUpdatedAt(id, NOW);
    expect(
      await projects.edit(id, content({ responsibilities: ['lead'] }), {
        openedUpdatedAt: OPENED_AT,
        now: '2026-11-05T00:00:00.000Z',
      }),
    ).toEqual({ ok: false, reason: 'conflict' });
    expect((await projects.findForEdit(id))?.responsibilities).toEqual(['design']);
  });
});

describe('サイトに載せるか（FR-044・FR-043）', () => {
  it('登録した値を持ち、編集で切り替えると訪問者への取り出しが変わる', async () => {
    const id = await register({ slug: 'switch-status', isMasked: false });
    expect(await projects.findForEdit(id)).toMatchObject({ status: 'draft' });
    expect(await projects.hasSlug('switch-status')).toBe(false);

    await setUpdatedAt(id, OPENED_AT);
    expect(
      await projects.edit(
        id,
        content({ slug: 'switch-status', isMasked: false, status: 'published' }),
        {
          openedUpdatedAt: OPENED_AT,
          now: NOW,
        },
      ),
    ).toEqual({ ok: true });
    expect(await projects.findForEdit(id)).toMatchObject({ status: 'published' });
    expect((await projects.list()).find((p) => p.id === id)).toMatchObject({ status: 'published' });
    expect(await projects.hasSlug('switch-status')).toBe(true);
  });
});

describe('edit', () => {
  it('開いたときの更新日時が今と同じなら書き、更新日時を新しい値にする（R7）', async () => {
    const id = await register();
    await setUpdatedAt(id, OPENED_AT);
    expect(
      await projects.edit(id, content({ title: '直した題' }), {
        openedUpdatedAt: OPENED_AT,
        now: NOW,
      }),
    ).toEqual({ ok: true });
    expect(await projects.findForEdit(id)).toMatchObject({ title: '直した題', updatedAt: NOW });
  });

  it('先に書き換えられていたら、何も書かない（FR-042）', async () => {
    const id = await register();
    await setUpdatedAt(id, '2026-11-02T00:00:00.000Z');
    const before = await readProjectRow(id);
    expect(
      await projects.edit(id, content({ title: '後から保存した題' }), {
        openedUpdatedAt: OPENED_AT,
        now: NOW,
      }),
    ).toEqual({ ok: false, reason: 'conflict' });
    expect(await readProjectRow(id)).toEqual(before);
  });

  it('ほかの実績の識別子には変えない（FR-013）', async () => {
    await register({ slug: 'taken' });
    const id = await register({ isMasked: false, slug: 'mine' });
    await setUpdatedAt(id, OPENED_AT);
    expect(
      await projects.edit(id, content({ isMasked: false, slug: 'taken' }), {
        openedUpdatedAt: OPENED_AT,
        now: NOW,
      }),
    ).toEqual({ ok: false, reason: 'slug-taken' });
    expect((await projects.findForEdit(id))?.slug).toBe('mine');
  });

  it('秘匿化した組織名の無い組織へ、秘匿化したまま移さない（FR-001）', async () => {
    const id = await register();
    await setUpdatedAt(id, OPENED_AT);
    await insertOrganization(env.DB, { name: '名前の無い組織', nameMasked: null });
    expect(
      await projects.edit(
        id,
        content({ organizationName: '名前の無い組織', organizationNameMasked: null }),
        {
          openedUpdatedAt: OPENED_AT,
          now: NOW,
        },
      ),
    ).toEqual({ ok: false, reason: 'masked-name-required' });
    expect((await projects.findForEdit(id))?.organization.name).toBe('作り物株式会社');
  });
});

describe('拒まれた登録はどの表にも書かない（docs/SOFTWARE_DESIGN.md の設計原則 1）', () => {
  it('秘匿化した組織名が要るとして拒んだら、新しい組織を作らない（FR-001）', async () => {
    expect(
      await projects.register(
        content({ organizationName: '新しい組織', organizationNameMasked: null }),
      ),
    ).toEqual({ ok: false, reason: 'masked-name-required' });
    expect(
      await env.DB.prepare('SELECT 1 FROM organization WHERE name = ?').bind('新しい組織').first(),
    ).toBeNull();
  });
});

describe('拒まれた編集はどの表にも書かない（docs/SOFTWARE_DESIGN.md の設計原則 1）', () => {
  const readOrganization = (name: string) =>
    env.DB.prepare('SELECT name, name_masked FROM organization WHERE name = ?').bind(name).first();

  it('先に書き換えられていたら、新しい組織を作らない', async () => {
    const id = await register();
    await setUpdatedAt(id, '2026-11-02T00:00:00.000Z');
    expect(
      await projects.edit(
        id,
        content({ organizationName: '新しい組織', organizationNameMasked: '新しい秘匿名' }),
        { openedUpdatedAt: OPENED_AT, now: NOW },
      ),
    ).toEqual({ ok: false, reason: 'conflict' });
    expect(await readOrganization('新しい組織')).toBeNull();
  });

  it('先に書き換えられていたら、既にある組織に秘匿化した組織名を入れない', async () => {
    const id = await register();
    await setUpdatedAt(id, '2026-11-02T00:00:00.000Z');
    await insertOrganization(env.DB, { name: '名前の無い組織', nameMasked: null });
    expect(
      await projects.edit(
        id,
        content({ organizationName: '名前の無い組織', organizationNameMasked: '新しい秘匿名' }),
        { openedUpdatedAt: OPENED_AT, now: NOW },
      ),
    ).toEqual({ ok: false, reason: 'conflict' });
    expect(await readOrganization('名前の無い組織')).toEqual({
      name: '名前の無い組織',
      name_masked: null,
    });
  });

  it('秘匿化した組織名が要るとして拒んだら、新しい組織を作らない（FR-001）', async () => {
    const id = await register();
    await setUpdatedAt(id, OPENED_AT);
    expect(
      await projects.edit(
        id,
        content({ organizationName: '新しい組織', organizationNameMasked: null }),
        { openedUpdatedAt: OPENED_AT, now: NOW },
      ),
    ).toEqual({ ok: false, reason: 'masked-name-required' });
    expect(await readOrganization('新しい組織')).toBeNull();
  });

  it('開いた後に消されていたら not-found を返し、組織を作らない', async () => {
    const id = await register();
    await projects.delete(id);
    expect(
      await projects.edit(
        id,
        content({ organizationName: '新しい組織', organizationNameMasked: '新しい秘匿名' }),
        { openedUpdatedAt: OPENED_AT, now: NOW },
      ),
    ).toEqual({ ok: false, reason: 'not-found' });
    expect(await readOrganization('新しい組織')).toBeNull();
  });
});

describe('delete', () => {
  it('写した職務経歴書の行を残し、指す id を空にしてから消す（R8）', async () => {
    const id = await register();
    const skillId = await insertSkill(env.DB);
    await linkProjectSkill(env.DB, id, skillId);
    const resume = await insertResume(env.DB);
    await insertResumeProject(env.DB, { resumeId: resume.id, projectId: id, title: '写した題' });

    expect(await projects.delete(id)).toEqual({ ok: true, storageKeys: [] });
    expect(await projects.findForEdit(id)).toBeNull();
    expect(await env.DB.prepare('SELECT project_id, title FROM resume_project').first()).toEqual({
      project_id: null,
      title: '写した題',
    });
    expect(
      (await env.DB.prepare('SELECT count(*) AS n FROM project_skill').first<{ n: number }>())?.n,
    ).toBe(0);
  });

  it('無い id なら ok: false', async () => {
    expect(await projects.delete(999)).toEqual({ ok: false });
  });

  it('画像の行も消し、消した画像の置き場のキーを返す', async () => {
    const id = await register();
    const key = crypto.randomUUID();
    await projects.addMedia(id, { storageKey: key, size: 64 }, { asCardImage: true });
    expect(await projects.delete(id)).toEqual({ ok: true, storageKeys: [key] });
    expect(
      await env.DB.prepare('SELECT 1 FROM media WHERE storage_key = ?').bind(key).first(),
    ).toBeNull();
  });
});

describe('画像（FR-027・FR-028）', () => {
  it('画像を大きさとともに記録し、編集の画面の値に足した順で出す', async () => {
    const id = await register();
    const [first, second] = [crypto.randomUUID(), crypto.randomUUID()];
    expect(
      await projects.addMedia(id, { storageKey: first, size: 64 }, { asCardImage: false }),
    ).toEqual({ ok: true });
    await projects.addMedia(id, { storageKey: second, size: 128 }, { asCardImage: false });
    const project = await projects.findForEdit(id);
    expect(project?.mediaStorageKeys).toEqual([first, second]);
    expect(project?.cardMediaKey).toBeNull();
    expect(
      await env.DB.prepare('SELECT size FROM media WHERE storage_key = ?').bind(second).first(),
    ).toEqual({ size: 128 });
  });

  it('代表画像にもする指定なら、同じ操作で代表画像にする', async () => {
    const id = await register();
    const key = crypto.randomUUID();
    await projects.addMedia(id, { storageKey: key, size: 64 }, { asCardImage: true });
    expect((await projects.findForEdit(id))?.cardMediaKey).toBe(key);
  });

  it('無い実績には記録しない', async () => {
    expect(
      await projects.addMedia(
        999,
        { storageKey: crypto.randomUUID(), size: 64 },
        { asCardImage: true },
      ),
    ).toEqual({ ok: false });
  });

  it('代表画像はその実績の画像だけから選べ、外せる', async () => {
    const id = await register();
    const other = await register();
    const own = crypto.randomUUID();
    const others = crypto.randomUUID();
    await projects.addMedia(id, { storageKey: own, size: 64 }, { asCardImage: false });
    await projects.addMedia(other, { storageKey: others, size: 64 }, { asCardImage: false });

    expect(await projects.changeCardImage(id, own)).toEqual({ ok: true });
    expect((await projects.findForEdit(id))?.cardMediaKey).toBe(own);
    expect(await projects.changeCardImage(id, others)).toEqual({
      ok: false,
      reason: 'media-not-owned',
    });
    expect((await projects.findForEdit(id))?.cardMediaKey).toBe(own);
    expect(await projects.changeCardImage(id, null)).toEqual({ ok: true });
    expect((await projects.findForEdit(id))?.cardMediaKey).toBeNull();
    expect(await projects.changeCardImage(999, own)).toEqual({ ok: false, reason: 'not-found' });
  });

  it('画像の行を消す。代表画像なら代表画像を外し、ほかの画像は残す', async () => {
    const id = await register();
    const [card, kept] = [crypto.randomUUID(), crypto.randomUUID()];
    await projects.addMedia(id, { storageKey: card, size: 64 }, { asCardImage: true });
    await projects.addMedia(id, { storageKey: kept, size: 64 }, { asCardImage: false });

    expect(await projects.deleteMedia(id, card)).toEqual({ ok: true });
    expect(await projects.findForEdit(id)).toMatchObject({
      mediaStorageKeys: [kept],
      cardMediaKey: null,
    });
    expect(
      await env.DB.prepare('SELECT 1 FROM media WHERE storage_key = ?').bind(card).first(),
    ).toBeNull();
  });

  it('代表画像でない画像を消しても、代表画像は変えない', async () => {
    const id = await register();
    const [card, other] = [crypto.randomUUID(), crypto.randomUUID()];
    await projects.addMedia(id, { storageKey: card, size: 64 }, { asCardImage: true });
    await projects.addMedia(id, { storageKey: other, size: 64 }, { asCardImage: false });

    expect(await projects.deleteMedia(id, other)).toEqual({ ok: true });
    expect(await projects.findForEdit(id)).toMatchObject({
      mediaStorageKeys: [card],
      cardMediaKey: card,
    });
  });

  it('ほかの実績の画像は消さず、無い実績なら not-found', async () => {
    const id = await register();
    const other = await register();
    const others = crypto.randomUUID();
    await projects.addMedia(other, { storageKey: others, size: 64 }, { asCardImage: true });
    const images = [{ storageKey: others, alt: '図', caption: null }];
    await setUpdatedAt(other, OPENED_AT);
    await projects.edit(other, content({ images }), { openedUpdatedAt: OPENED_AT, now: NOW });

    expect(await projects.deleteMedia(id, others)).toEqual({
      ok: false,
      reason: 'media-not-owned',
    });
    expect(await projects.findForEdit(other)).toMatchObject({
      mediaStorageKeys: [others],
      cardMediaKey: others,
      images,
    });
    expect(await projects.deleteMedia(999, others)).toEqual({ ok: false, reason: 'not-found' });
  });

  it('訪問者向けには、本文が指すその実績の画像と代表画像のキーだけを出す（FR-030）', async () => {
    const own = crypto.randomUUID();
    const card = crypto.randomUUID();
    const notOwned = crypto.randomUUID();
    const slug = 'fake-media-project';
    const id = await register({
      slug,
      isMasked: false,
      status: 'published',
      description: `![図](media:${own})\n\n![よその図](media:${notOwned})`,
    });
    const other = await register();
    const dimensions = { width: 300, height: 200 };
    await projects.addMedia(id, { storageKey: own, size: 64, dimensions }, { asCardImage: false });
    await projects.addMedia(
      id,
      { storageKey: crypto.randomUUID(), size: 64, dimensions },
      { asCardImage: false },
    );
    await projects.addMedia(id, { storageKey: card, size: 64 }, { asCardImage: true });
    await projects.addMedia(other, { storageKey: notOwned, size: 64 }, { asCardImage: false });

    const visitor = await projects.findVisitorBySlug(slug);
    expect(visitor).toMatchObject({
      isMasked: false,
      media: [own],
      cardImageKey: card,
      // 大きさが分からない画像と、訪問者に出さない画像の大きさは持たない
      dimensions: { [own]: { width: 300, height: 200 } },
    });
    expect(Object.keys((visitor as { dimensions: object }).dimensions)).toEqual([own]);
  });
});

describe('並べる画像（issue #519）', () => {
  const addMedia = async (id: number, asCardImage = false) => {
    const storageKey = crypto.randomUUID();
    await projects.addMedia(id, { storageKey, size: 64 }, { asCardImage });
    return storageKey;
  };
  const image = (storageKey: string, caption: string | null = null) => ({
    storageKey,
    alt: `図 ${storageKey}`,
    caption,
  });
  const imagesOf = async (id: number) => (await projects.findForEdit(id))?.images;
  /** 並びを保存する。開いたときの更新日時は、いまの値を使う */
  const save = async (
    id: number,
    images: ReturnType<typeof image>[],
    overrides: Parameters<typeof content>[0] = {},
  ) => {
    await setUpdatedAt(id, OPENED_AT);
    return projects.edit(id, content({ ...overrides, images }), {
      openedUpdatedAt: OPENED_AT,
      now: NOW,
    });
  };

  it('渡した順に持ち、保存のたびに並びの全体を置き換え、空なら 0 枚にする', async () => {
    const id = await register();
    const [a, b, c] = [await addMedia(id), await addMedia(id), await addMedia(id)];
    expect(await imagesOf(id)).toEqual([]);

    expect(await save(id, [image(c, 'キャプション'), image(a)])).toEqual({ ok: true });
    expect(await imagesOf(id)).toEqual([image(c, 'キャプション'), image(a)]);

    await save(id, [image(a), image(b), image(c)]);
    expect(await imagesOf(id)).toEqual([image(a), image(b), image(c)]);

    await save(id, []);
    expect(await imagesOf(id)).toEqual([]);
  });

  it('ほかの実績の画像は入れず、ほかの実績の並びは変えない', async () => {
    const id = await register();
    const other = await register();
    const [own, others] = [await addMedia(id), await addMedia(other)];
    await save(other, [image(others)]);

    await save(id, [image(others), image(own)]);
    expect(await imagesOf(id)).toEqual([image(own)]);
    expect(await imagesOf(other)).toEqual([image(others)]);
  });

  it('先に書き換えられていたら、並びを変えない（FR-042）', async () => {
    const id = await register();
    const [a, b] = [await addMedia(id), await addMedia(id)];
    await save(id, [image(a)]);
    expect(
      await projects.edit(id, content({ images: [image(b)] }), {
        openedUpdatedAt: OPENED_AT,
        now: '2026-11-05T00:00:00.000Z',
      }),
    ).toEqual({ ok: false, reason: 'conflict' });
    expect(await imagesOf(id)).toEqual([image(a)]);
  });

  it('並べた画像を消すと並びからも外し、残りの順を保ち、更新日時を進める', async () => {
    const id = await register();
    const [a, b, c] = [await addMedia(id, true), await addMedia(id), await addMedia(id)];
    await save(id, [image(c), image(a), image(b)]);

    expect(await projects.deleteMedia(id, a)).toEqual({ ok: true });
    const project = await projects.findForEdit(id);
    expect(project).toMatchObject({
      images: [image(c), image(b)],
      mediaStorageKeys: [b, c],
      cardMediaKey: null,
    });
    expect(project?.updatedAt).not.toBe(NOW);

    // 並べていない画像を消しても、更新日時は変えない
    const unlisted = await addMedia(id);
    await setUpdatedAt(id, NOW);
    await projects.deleteMedia(id, unlisted);
    expect((await projects.findForEdit(id))?.updatedAt).toBe(NOW);
  });

  it('実績を消すと、並びも画像の行も消える', async () => {
    const id = await register();
    const key = await addMedia(id, true);
    await save(id, [image(key)]);
    expect(await projects.delete(id)).toEqual({ ok: true, storageKeys: [key] });
    expect(await env.DB.prepare('SELECT 1 FROM project_image').first()).toBeNull();
    expect(await env.DB.prepare('SELECT 1 FROM media').first()).toBeNull();
  });

  it('訪問者には、サイトに載せる秘匿化しない実績でだけ、決めた順で出す（FR-030・FR-045）', async () => {
    const id = await register({ isMasked: false });
    const [a, b] = [await addMedia(id), await addMedia(id)];
    const images = [image(b, 'キャプション'), image(a)];
    const visitorAfter = async (isMasked: boolean, status: 'draft' | 'published') => {
      const slug = `images-${isMasked}-${status}`;
      await save(id, images, { slug, isMasked, status });
      return projects.findVisitorBySlug(slug);
    };

    expect(await visitorAfter(false, 'published')).toMatchObject({ media: [], images });
    expect(await visitorAfter(false, 'draft')).toBeNull();
    expect(await visitorAfter(true, 'draft')).toBeNull();
    const masked = await visitorAfter(true, 'published');
    expect(masked).toMatchObject({ isMasked: true });
    expect(masked).not.toHaveProperty('images');
    expect(JSON.stringify(masked)).not.toContain(a);
  });
});

describe('一覧と有無', () => {
  it('始まりの日の新しい順に並べる', async () => {
    const orgId = await insertOrganization(env.DB);
    await insertProject(env.DB, { organizationId: orgId, title: '古い', startedOn: '2019-01-01' });
    await insertProject(env.DB, {
      organizationId: orgId,
      title: '新しい',
      startedOn: '2024-01-01',
    });
    expect((await projects.list()).map((p) => p.title)).toEqual(['新しい', '古い']);
  });

  it('種類を渡すと、その種類の実績だけを返す（issue #330）', async () => {
    const orgId = await insertOrganization(env.DB);
    await insertProject(env.DB, { organizationId: orgId, title: '開発', kinds: ['develop'] });
    await insertProject(env.DB, { organizationId: orgId, title: '登壇', kinds: ['talk'] });
    expect((await projects.list({ kind: 'talk' })).map((p) => p.title)).toEqual(['登壇']);
    expect(await projects.list()).toHaveLength(2);
  });

  it('組織の uid を渡すと、その組織の実績だけを返し、種類と組み合わせられる（issue #330）', async () => {
    const a = await insertOrganization(env.DB, { name: '作り物 A' });
    const b = await insertOrganization(env.DB, { name: '作り物 B' });
    await insertProject(env.DB, { organizationId: a, title: 'A の開発', kinds: ['develop'] });
    await insertProject(env.DB, { organizationId: a, title: 'A の登壇', kinds: ['talk'] });
    await insertProject(env.DB, { organizationId: b, title: 'B の登壇', kinds: ['talk'] });
    const uidOf = async (id: number) =>
      (await env.DB.prepare('SELECT uid FROM organization WHERE id = ?').bind(id).first<{
        uid: string;
      }>())!.uid;
    const aUid = await uidOf(a);
    const titles = async (filter: Parameters<typeof projects.list>[0]) =>
      (await projects.list(filter)).map((p) => p.title).sort();
    expect(await titles({ organizationUid: aUid })).toEqual(['A の登壇', 'A の開発'].sort());
    expect(await titles({ kind: 'talk', organizationUid: aUid })).toEqual(['A の登壇']);
    expect(await titles({ organizationUid: 'f'.repeat(32) })).toEqual([]);
  });

  it('サイトに載せるかと秘匿化するかを渡すと、どちらも満たす実績だけを返す（issue #330）', async () => {
    const orgId = await insertOrganization(env.DB, { nameMasked: '作り物の秘匿化した組織' });
    const rows = [
      { title: '載せる・秘匿化する', status: 'published', isMasked: true },
      { title: '載せる・秘匿化しない', status: 'published', isMasked: false },
      { title: '載せない・秘匿化する', status: 'draft', isMasked: true },
    ] as const;
    for (const row of rows) await insertProject(env.DB, { organizationId: orgId, ...row });
    const titles = async (filter: Parameters<typeof projects.list>[0]) =>
      (await projects.list(filter)).map((p) => p.title).sort();
    expect(await titles({ status: 'published' })).toEqual(
      ['載せる・秘匿化する', '載せる・秘匿化しない'].sort(),
    );
    expect(await titles({ isMasked: false })).toEqual(['載せる・秘匿化しない']);
    expect(await titles({ status: 'draft', isMasked: true })).toEqual(['載せない・秘匿化する']);
    expect(await titles({ status: 'draft', isMasked: false })).toEqual([]);
  });

  it('組織の選択肢は、実績を持つ組織だけを名前の順に返す（issue #330）', async () => {
    const b = await insertOrganization(env.DB, { name: '作り物 B' });
    const a = await insertOrganization(env.DB, { name: '作り物 A' });
    await insertOrganization(env.DB, { name: '作り物 実績なし' });
    await insertProject(env.DB, { organizationId: b });
    await insertProject(env.DB, { organizationId: a });
    const options = await projects.listOrganizationOptions();
    expect(options.map((o) => o.name)).toEqual(['作り物 A', '作り物 B']);
    expect(options.every((o) => /^[0-9a-f]{32}$/.test(o.uid))).toBe(true);
  });

  it('一覧の行は、本文・その実績の画像のキー・代表画像のキーを持つ（issue #330）', async () => {
    const own = crypto.randomUUID();
    const card = crypto.randomUUID();
    const id = await register({ description: `![図](media:${own})` });
    const other = await register();
    await projects.addMedia(id, { storageKey: own, size: 64 }, { asCardImage: false });
    await projects.addMedia(id, { storageKey: card, size: 64 }, { asCardImage: true });
    await projects.addMedia(
      other,
      { storageKey: crypto.randomUUID(), size: 64 },
      {
        asCardImage: false,
      },
    );

    const row = (await projects.list()).find((p) => p.id === id);
    expect(row).toMatchObject({
      description: `![図](media:${own})`,
      mediaStorageKeys: [own, card],
      cardMediaKey: card,
    });
  });

  it('識別子の有無を返す', async () => {
    await register({ slug: 'exists', status: 'published' });
    expect(await projects.hasSlug('exists')).toBe(true);
    expect(await projects.hasSlug('absent')).toBe(false);
  });
});

describe('uid（管理画面の URL とフォームの識別子）', () => {
  it('登録は DB が入れた 32 文字の 16 進の uid を返し、編集と一覧の行も同じ uid を持つ', async () => {
    const result = await projects.register(content());
    if (!result.ok) throw new Error(`実績を登録できなかった: ${result.reason}`);
    expect(result.uid).toMatch(/^[0-9a-f]{32}$/);
    expect((await projects.findForEdit(result.id))?.uid).toBe(result.uid);
    expect((await projects.list()).map((p) => p.uid)).toEqual([result.uid]);
  });

  it('uid から id を引く。無い uid なら null', async () => {
    const result = await projects.register(content());
    if (!result.ok) throw new Error(`実績を登録できなかった: ${result.reason}`);
    expect(await projects.findIdByUid(result.uid)).toBe(result.id);
    expect(await projects.findIdByUid('0'.repeat(32))).toBeNull();
  });
});
