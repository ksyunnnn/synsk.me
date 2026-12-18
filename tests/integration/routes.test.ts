import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestServer, type TestServer } from './support/d1';

/**
 * 本番のビルド出力を workerd で起動し、訪問者が到達する経路を検査する。
 *
 * `vinext build` が `wrangler.jsonc` を読み、binding とアセットの位置を解決した
 * 設定を `dist/server/wrangler.json` に書き出す。直下の `wrangler.jsonc` を渡すと
 * `dist/client` が未解決のまま扱われる。
 *
 * `scripts/verify-deploy.mjs` は同じ経路を本番の URL に対して検査する。あちらは
 * 環境と設定が原因の欠陥を、こちらは変更が原因の欠陥を担う。Google SRE Book が
 * traditional test と production test を別系統と定義するのに従う。
 *
 * エッジのキャッシュそのものはここで検査しない。Workers Cache への保存は、ローカルの
 * workerd では起きない。外に出る指示は `cache-candidates.test.ts` が見る。
 *
 * トップ（`routes.home`）は要求ごとに D1 の一覧を読むため、`migrations/` を当てた D1 で起動する。
 */

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47];

let ctx: TestServer;

beforeAll(async () => {
  ctx = await startTestServer();
}, 60_000);

afterAll(async () => {
  await ctx?.close();
});

describe('訪問者が到達する経路', () => {
  it('/ が HTML を返す', async () => {
    const res = await ctx.server.fetch('/');
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toMatch(/^text\/html/);
  });

  it('/ が題を持つ', async () => {
    const html = await (await ctx.server.fetch('/')).text();
    expect(html).toMatch(/<title>[^<]+<\/title>/);
  });

  /**
   * リンクが貼られたときのカードの画像（docs/CRAWLING.md）。クローラは絶対 URL で読む。
   * ビルドに SITE_ORIGIN を渡さないときは、本番の origin を指す（next.config.js）。渡したビルドで
   * 回すときは、その値を指すことを確かめる
   */
  it('/ の og:image が本番の origin の絶対 URL を指す', async () => {
    const html = await (await ctx.server.fetch('/')).text();
    const image = /<meta property="og:image" content="([^"]+)"/.exec(html)?.[1];
    const origin = process.env.SITE_ORIGIN || 'https://synsk.me';
    expect(image?.startsWith(`${origin}/opengraph-image`)).toBe(true);
  });

  it('/ の twitter:card は大きい画像のカード（サイト全体の設定。note のページだけが summary）', async () => {
    const html = await (await ctx.server.fetch('/')).text();
    expect(html).toMatch(/<meta name="twitter:card" content="summary_large_image"/);
  });

  it('/ の head から RSS を見つけられる（specs/003-note の FR-044）', async () => {
    const html = await (await ctx.server.fetch('/')).text();
    const link = /<link[^>]*type="application\/rss\+xml"[^>]*>/.exec(html)?.[0];
    const origin = process.env.SITE_ORIGIN || 'https://synsk.me';
    expect(link).toContain('rel="alternate"');
    expect(link).toContain(`href="${origin}/feed.xml"`);
  });

  it('/feed.xml が RSS を返す（specs/003-note の FR-043）', async () => {
    const res = await ctx.server.fetch('/feed.xml');
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toMatch(/^application\/rss\+xml/);
    expect(await res.text()).toMatch(/<rss version="2.0"/);
  });

  it('存在しない経路は 404 を返す', async () => {
    const res = await ctx.server.fetch('/__nonexistent');
    expect(res.status).toBe(404);
  });
});

describe('画像を生成する経路', () => {
  /**
   * `next/og` の `ImageResponse` は satori と resvg の上に載る。vinext の README は
   * これらが Vite の RSC 開発環境で落ちうると挙げている。本番ビルドに対して
   * 実際に生成できることを確かめる。
   */
  it.each(['/icon', '/opengraph-image'])('%s が PNG を返す', async (path) => {
    const res = await ctx.server.fetch(path);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toMatch(/^image\/png/);

    const bytes = new Uint8Array(await res.arrayBuffer());
    expect(Array.from(bytes.slice(0, 4))).toEqual(PNG_SIGNATURE);
  });
});
