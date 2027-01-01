import { readFile } from 'node:fs/promises';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { isNoStore } from '../../scripts/lib/verify-deploy.mjs';
import { insertActivity } from '../support/activity-rows';
import { insertOrganization, insertProject } from '../support/career-and-project-rows';
import { insertNote, publishNoteRow } from '../support/note-rows';
import { startTestServer, type TestServer } from './support/d1';

/**
 * エッジのキャッシュに載りうる経路を、本番のビルド出力から確かめる。
 *
 * vinext 1.2 は、ページの応答を Workers Cache を通して返し、応答のキャッシュの指示で
 * 保存するかを決める（`@vinext/cloudflare/dist/cache/cdn-adapter.worker.js` の
 * `forbidsSharedStorage`）。保存できない応答は `no-store` のまま外に出る。保存そのものは
 * 手元の workerd で起きないため、ここでは外に出る指示を見て、`no-store` でないものを
 * 保存できる応答とみなす。
 *
 * キャッシュしてよいのは、誰が要求しても同じになる応答だけ。オーナーの画面や、秘匿化した
 * 実績のページが載ると、見せない内容の写しが残る。
 */

/** `vinext build` が見つけた、動的なセグメントを持たない経路（HTML と RSC） */
const PRERENDER_PATHS = './dist/server/vinext-prerender-paths.json';

/**
 * キャッシュに載ってよい経路のホワイトリスト。誰が要求しても同じ応答になるものだけを置く。
 * 経路を足すときは、データや認証によって応答が変わらないことを確かめてから足す。
 */
const CACHEABLE_PATHS = [
  // D1 の一覧を読む。オーナーの操作と定期実行の後に消す（specs/005-feed/research.md の R9）
  '/',
  '/activities',
  // データも認証も使わない。`/contact` は来たページで中身が変わるので載せない
  '/about',
  '/privacy',
];

/**
 * ビルドの経路の一覧に載らない、画像を返す経路。データも認証も使わず、誰が要求しても
 * 同じ画像になるため、キャッシュに載ってよい。Next.js の既定の
 * `public, max-age=0, must-revalidate` を返す
 */
const IMAGE_PATHS = ['/icon', '/opengraph-image'];

/** 画面の間を移るときの RSC の要求（`tests/integration/private-responses.test.ts` と同じ形） */
const AS_RSC = { headers: { rsc: '1' }, query: '?_rsc' };

let ctx: TestServer;

beforeAll(async () => {
  ctx = await startTestServer();
}, 60_000);

afterAll(async () => {
  await ctx?.close();
});

const isStorable = async (path: string, init: { headers?: Record<string, string> } = {}) => {
  const res = await ctx.server.fetch(path, { ...init, redirect: 'manual' });
  await res.arrayBuffer();
  return !isNoStore(res.headers);
};

describe('エッジのキャッシュに載りうる経路', () => {
  /** worker/purge-pages.ts がこの名前の入口から写しを消す。名前が変わると、写しが消えずに残る */
  it('写しを持つ入口は VinextCachedResponse', async () => {
    const { exports } = JSON.parse(await readFile('./dist/server/wrangler.json', 'utf8')) as {
      exports: Record<string, { cache?: { enabled: boolean } }>;
    };
    const cached = Object.keys(exports).filter((name) => exports[name]?.cache?.enabled);
    expect(cached).toEqual(['VinextCachedResponse']);
  });

  it('誰が要求しても同じになる経路だけ', async () => {
    const { paths, rscPaths } = JSON.parse(await readFile(PRERENDER_PATHS, 'utf8')) as {
      paths: string[];
      rscPaths: string[];
    };
    // 一覧の経路がビルドから消えていないこと
    expect(paths).toEqual(expect.arrayContaining(CACHEABLE_PATHS));

    const storable = [];
    for (const path of [...paths, ...IMAGE_PATHS]) if (await isStorable(path)) storable.push(path);
    expect(storable.sort()).toEqual([...CACHEABLE_PATHS, ...IMAGE_PATHS].sort());

    const storableRsc = [];
    for (const path of rscPaths)
      if (await isStorable(`${path}${AS_RSC.query}`, { headers: AS_RSC.headers }))
        storableRsc.push(path);
    expect(CACHEABLE_PATHS).toEqual(expect.arrayContaining(storableRsc));
  });

  /**
   * `'use cache'` の結果が Worker のメモリに残ると、エッジの写しを消した後に、古い結果から
   * ページが作られる（next.config.js の `cacheMaxMemorySize`）
   */
  it.each(['/', '/activities'])(
    '%s は、D1 が変わった直後の要求から新しい内容で作る',
    async (path) => {
      const title = `作り物の実績 ${path}`;
      expect(await (await ctx.server.fetch(path)).text()).not.toContain(title);
      const organizationId = await insertOrganization(ctx.db, { name: `作り物の組織 ${path}` });
      await insertProject(ctx.db, { organizationId, title, isMasked: false, status: 'published' });
      expect(await (await ctx.server.fetch(path)).text()).toContain(title);
    },
  );

  describe.each([
    ['HTML', { headers: {}, query: '' }],
    ['RSC', AS_RSC],
  ])('識別子を持つページ（%s）', (as, { headers, query }) => {
    const slugOf = (name: string) => `cache-${name}-${as.toLowerCase()}`;
    const isPageStorable = (path: string) => isStorable(`${path}${query}`, { headers });
    const insertFakeProject = async (slug: string, isMasked: boolean) =>
      insertProject(ctx.db, {
        organizationId: await insertOrganization(ctx.db, {
          name: `作り物の組織 ${slug}`,
          nameMasked: 'ある組織',
        }),
        slug,
        title: `作り物の実績 ${slug}`,
        titleMasked: '秘匿化した題',
        isMasked,
        status: 'published',
      });

    it('秘匿化しない実績は載せ、秘匿化した後は載せない', async () => {
      const slug = slugOf('project');
      const id = await insertFakeProject(slug, false);
      expect(await isPageStorable(`/projects/${slug}`)).toBe(true);
      await ctx.db.prepare('UPDATE project SET is_masked = 1 WHERE id = ?').bind(id).run();
      expect(await isPageStorable(`/projects/${slug}`)).toBe(false);
    });

    it('公開した note は載せ、下書きに戻した後は載せない', async () => {
      const slug = slugOf('note');
      const { id } = await insertNote(ctx.db, { slug });
      expect(await isPageStorable(`/notes/${slug}`)).toBe(false);
      await publishNoteRow(ctx.db, id);
      expect(await isPageStorable(`/notes/${slug}`)).toBe(true);
      await ctx.db.prepare("UPDATE note SET status = 'draft' WHERE id = ?").bind(id).run();
      expect(await isPageStorable(`/notes/${slug}`)).toBe(false);
    });

    it('life event は載せる', async () => {
      const slug = slugOf('life-event');
      await insertActivity(ctx.db, {
        source: 'life_event',
        slug,
        title: '作り物の出来事',
        happenedOn: '2020-04-01',
      });
      expect(await isPageStorable(`/life-events/${slug}`)).toBe(true);
    });

    it.each(['/projects', '/notes', '/life-events'])('%s の無い識別子は載せない', async (base) => {
      expect(await isPageStorable(`${base}/cache-missing`)).toBe(false);
    });
  });

  // 表を消すので最後に置く
  it.each(['/', '/activities'])('%s は、D1 から読めないときの 500 を載せない', async (path) => {
    await ctx.db.exec('DROP VIEW IF EXISTS activity_feed');
    const res = await ctx.server.fetch(path);
    expect(res.status).toBe(500);
    expect(isNoStore(res.headers)).toBe(true);
  });
});
