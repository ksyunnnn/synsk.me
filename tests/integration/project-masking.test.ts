import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestServer, type TestServer } from './support/d1';
import { encodeForm, readActionFields } from './support/form';
import {
  insertCareer,
  insertOrganization,
  insertProject,
  readProjectFormValues,
  uidOf,
} from '../support/career-and-project-rows';
import { insertMedia, insertProjectImages, putMediaObject } from '../support/media-rows';
import { insertNote, publishNoteRow } from '../support/note-rows';
import { isNoStore } from '../../scripts/lib/verify-deploy.mjs';

/**
 * 秘匿化した実績の実際の値を、訪問者への応答に含めない（specs/001-career-and-project/spec.md の
 * SC-001・FR-019・FR-021・FR-022・FR-026・FR-030）。秘匿化しない実績は実際の値で出す（FR-023）。
 * 秘匿化を切り替えた直後の要求から新しい状態で出す（FR-043）。
 *
 * 応答は、HTML と、画面の間を移るときの RSC のペイロードの両方を調べる。`<title>` と OGP は
 * HTML の `<head>` に含まれる。
 */

/** 秘匿化した実績の、訪問者に出してはいけない値。どれも作り物で、ほかの値と重ならない */
const HIDDEN = {
  organizationName: '隠す作り物株式会社',
  title: '隠す作り物の受託開発',
  description: '隠す作り物の本文',
  url: 'https://hidden.example.com/fake-project',
  repositoryUrl: 'https://hidden.example.com/fake-repository',
  storageKey: 'hidden-fake-media-key.png',
};

/** 秘匿化した実績が訪問者に出す値 */
const SHOWN = { organizationName: '見せる作り物の会社', title: '見せる業務システムの開発' };

const MASKED_SLUG = '5d0e6c2a-7b1f-4c3d-9e8f-0a1b2c3d4e5f';

/** 秘匿化した組織名の無い組織を指す、秘匿化した実績。保存のときに止めるため、行を直に入れる */
const NO_MASKED_NAME = {
  slug: '9a8b7c6d-1111-4222-8333-444455556666',
  organizationName: '秘匿化した組織名の無い作り物の組織',
  title: '秘匿化した組織名の無い組織の題',
};
const UNMASKED = {
  slug: 'fake-open-app',
  organizationName: '公開する作り物の個人',
  title: '公開する作り物のアプリ',
};

/**
 * 秘匿化に切り替える実績の組織。ほかの実績と組織を分ける。ページはサイトのほかの中身の一覧も持ち
 * （FR-050）、同じ組織の秘匿化しない実績があると、その組織名が一覧から応答に入るため
 */
const TOGGLE_ORGANIZATION = '切り替える作り物の組織';

/** 職歴の組織。サイトの中で、一覧と直近のアクティビティにだけ出る */
const CAREER_ORGANIZATION = '職歴だけを持つ作り物の組織';

/** 送り手ごとの上限を数えるために、Cloudflare が付ける接続元 */
const SENDER = { 'cf-connecting-ip': '192.0.2.1' };

const AS_HTML = { headers: {}, query: '' };
const AS_RSC = { headers: { rsc: '1' }, query: '?_rsc' };

let ctx: TestServer;
let maskedId: number;
let toggleId: number;

const fetchVisitor = async (slug: string, as: typeof AS_HTML) => {
  const res = await ctx.server.fetch(`/projects/${slug}${as.query}`, {
    headers: as.headers,
    redirect: 'manual',
  });
  return { status: res.status, text: await res.text() };
};

const expectNoHiddenValues = (text: string) => {
  for (const [name, value] of Object.entries(HIDDEN)) {
    expect(text, `${name} が応答に含まれる`).not.toContain(value);
  }
};

beforeAll(async () => {
  ctx = await startTestServer({
    seed: async (db) => {
      const hiddenOrg = await insertOrganization(db, {
        name: HIDDEN.organizationName,
        nameMasked: SHOWN.organizationName,
      });
      maskedId = await insertProject(db, {
        organizationId: hiddenOrg,
        slug: MASKED_SLUG,
        title: HIDDEN.title,
        titleMasked: SHOWN.title,
        description: HIDDEN.description,
        url: HIDDEN.url,
        repositoryUrl: HIDDEN.repositoryUrl,
        isMasked: true,
        status: 'published',
      });
      // 代表画像も持たせる。秘匿化した実績では、画像を指す値も応答に含めない（FR-030）
      await insertMedia(
        db,
        { projectId: maskedId },
        { storageKey: HIDDEN.storageKey, asCard: true },
      );

      const noMaskedNameOrg = await insertOrganization(db, {
        name: NO_MASKED_NAME.organizationName,
        nameMasked: null,
      });
      await insertProject(db, {
        organizationId: noMaskedNameOrg,
        slug: NO_MASKED_NAME.slug,
        title: NO_MASKED_NAME.title,
        isMasked: true,
        status: 'published',
      });

      const openOrg = await insertOrganization(db, {
        name: UNMASKED.organizationName,
        nameMasked: '個人',
      });
      await insertProject(db, {
        organizationId: openOrg,
        slug: UNMASKED.slug,
        title: UNMASKED.title,
        isMasked: false,
        status: 'published',
      });
      const toggleOrg = await insertOrganization(db, {
        name: TOGGLE_ORGANIZATION,
        nameMasked: 'ある組織',
      });
      toggleId = await insertProject(db, {
        organizationId: toggleOrg,
        slug: 'fake-toggle-app',
        title: '切り替える作り物のアプリ',
        titleMasked: '切り替える秘匿化した題',
        isMasked: false,
        status: 'published',
      });
      await insertCareer(db, {
        organizationId: await insertOrganization(db, {
          name: CAREER_ORGANIZATION,
          nameMasked: null,
        }),
        isMasked: false,
        status: 'published',
      });
    },
  });
}, 60_000);

afterAll(async () => {
  await ctx?.close();
});

describe.each([
  ['HTML', AS_HTML],
  ['RSC', AS_RSC],
])('訪問者への応答（%s）', (_, as) => {
  it('秘匿化した実績は、秘匿化した題と秘匿化した組織名で出し、隠す値を 0 件含む（SC-001）', async () => {
    const { status, text } = await fetchVisitor(MASKED_SLUG, as);
    expect(status).toBe(200);
    expect(text).toContain(SHOWN.title);
    expect(text).toContain(SHOWN.organizationName);
    expectNoHiddenValues(text);
  });

  it('秘匿化した実績は、本文の場所に「非公開」と出す（FR-021）', async () => {
    expect((await fetchVisitor(MASKED_SLUG, as)).text).toContain('非公開');
  });

  it('秘匿化した組織名の無い組織を指す秘匿化した実績は、出さずに 404（plan.md の U2）', async () => {
    const { status, text } = await fetchVisitor(NO_MASKED_NAME.slug, as);
    if (as === AS_RSC) {
      expect(text).toContain('NEXT_HTTP_ERROR_FALLBACK;404');
    } else {
      expect(status).toBe(404);
    }
    expect(text).not.toContain(NO_MASKED_NAME.organizationName);
    expect(text).not.toContain(NO_MASKED_NAME.title);
  });

  it('秘匿化しない実績は、実際の題と組織名で出す（FR-023）', async () => {
    const { status, text } = await fetchVisitor(UNMASKED.slug, as);
    expect(status).toBe(200);
    expect(text).toContain(UNMASKED.title);
    expect(text).toContain(UNMASKED.organizationName);
    expect(text).not.toContain('非公開');
  });

  it.each(['/', '/activities/recent', '/dash/projects?selected={uid}'])(
    '訪問者が到達するほかの経路 %s も、隠す値を含まない',
    async (template) => {
      const path = template.replace('{uid}', await uidOf(ctx.db, 'project', maskedId));
      const query = path.includes('?') ? as.query.replace('?', '&') : as.query;
      const res = await ctx.server.fetch(`${path}${query}`, {
        headers: { ...as.headers, ...SENDER },
        redirect: 'manual',
      });
      expect(res.status).not.toBe(429);
      expectNoHiddenValues(await res.text());
    },
  );
});

it('秘匿化した実績のページの <title> と OGP は、秘匿化した題を使う', async () => {
  const { text } = await fetchVisitor(MASKED_SLUG, AS_HTML);
  expect(text).toMatch(new RegExp(`<title>${SHOWN.title}[^<]*</title>`));
  expect(text).toContain(`<meta property="og:title" content="${SHOWN.title}"`);
});

/** 1×1 の PNG（作り物）。共有の media-storage.ts が先頭のバイトで形式を見分ける */
const PNG = Uint8Array.from(
  atob(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  ),
  (char) => char.charCodeAt(0),
);

describe('実績の本文と画像（FR-021・FR-023・FR-027・FR-028・FR-030、SC-001）', () => {
  const OPEN_SLUG = 'fake-media-open';
  const MASKED_MEDIA_SLUG = '7c1d2e3f-4a5b-4c6d-8e7f-8091a2b3c4d5';
  const DRAFT_SLUG = 'fake-media-draft';
  const RAW_HTML = '<script>alert("作り物")</script>';
  const LISTED = { alt: '並べる作り物の図', caption: '並べる作り物のキャプション' };
  const MASKED_BODY = '隠す作り物の画像つきの本文';
  /** 外の URL の画像。作り物の URL で、表示では取りに行かない */
  const EXTERNAL_IMAGE_URL = 'https://example.com/fake-project-external.png';

  /** 実績に画像を 1 枚足し、足した画像のキーを返す。置き場と D1 に直接入れる */
  const upload = async (projectId: number, { asCard = false } = {}) => {
    const { MEDIA } = await ctx.server.getWorker<Pick<Cloudflare.Env, 'MEDIA'>>().getEnv();
    const storageKey = crypto.randomUUID();
    await putMediaObject(MEDIA, storageKey, PNG);
    await insertMedia(ctx.db, { projectId }, { storageKey, size: PNG.byteLength, asCard });
    return storageKey;
  };

  /** 実績に画像を 1 枚足し、本文の傍らに並べる画像にする */
  const uploadListed = async (projectId: number) => {
    const { MEDIA } = await ctx.server.getWorker<Pick<Cloudflare.Env, 'MEDIA'>>().getEnv();
    const storageKey = crypto.randomUUID();
    await putMediaObject(MEDIA, storageKey, PNG);
    const { id } = await insertMedia(ctx.db, { projectId }, { storageKey, size: PNG.byteLength });
    await insertProjectImages(ctx.db, projectId, [
      { mediaId: id, alt: LISTED.alt, caption: LISTED.caption },
    ]);
    return storageKey;
  };

  const setBody = (id: number, description: string) =>
    ctx.db.prepare('UPDATE project SET description = ? WHERE id = ?').bind(description, id).run();

  const fetchMedia = (slug: string, key: string) =>
    ctx.server.fetch(`/projects/${slug}/media/${key}`);

  const expectHidden = async (res: {
    status: number;
    headers: { get(name: string): string | null };
    arrayBuffer(): Promise<ArrayBuffer>;
  }) => {
    expect(res.status).toBe(404);
    expect(res.headers.get('cache-control')).toContain('no-store');
    expect((await res.arrayBuffer()).byteLength).toBe(0);
  };

  let openId: number;
  let maskedMediaId: number;
  let draftId: number;

  beforeAll(async () => {
    const org = await insertOrganization(ctx.db, {
      name: '画像の作り物の組織',
      nameMasked: '画像の作り物の秘匿化した組織',
    });
    openId = await insertProject(ctx.db, {
      organizationId: org,
      slug: OPEN_SLUG,
      title: '画像つきの作り物の実績',
      isMasked: false,
      status: 'published',
    });
    maskedMediaId = await insertProject(ctx.db, {
      organizationId: org,
      slug: MASKED_MEDIA_SLUG,
      title: '画像つきの隠す作り物の実績',
      titleMasked: '画像つきの秘匿化した題',
      isMasked: true,
      status: 'published',
    });
    draftId = await insertProject(ctx.db, {
      organizationId: org,
      slug: DRAFT_SLUG,
      title: 'サイトに載せない作り物の実績',
      isMasked: false,
      status: 'draft',
    });
  });

  it.each([
    ['HTML', AS_HTML],
    ['RSC', AS_RSC],
  ])('秘匿化しない実績の本文を Markdown で出し、生の HTML を通さない（%s）', async (_, as) => {
    await setBody(openId, `**強調した作り物の本文**\n\n${RAW_HTML}`);
    const { status, text } = await fetchVisitor(OPEN_SLUG, as);
    expect(status).toBe(200);
    expect(text).toContain('強調した作り物の本文');
    expect(text).not.toContain(RAW_HTML);
    if (as === AS_HTML) {
      expect(text).toContain('<strong>強調した作り物の本文</strong>');
      expect(text).toContain('&lt;script&gt;');
    }
  });

  it('本文が指す画像と代表画像は 200 で原本を返し、本文が指さない画像は 404', async () => {
    const bodyKey = await upload(openId);
    const cardKey = await upload(openId, { asCard: true });
    const unusedKey = await upload(openId);
    await setBody(openId, `![作り物の図](media:${bodyKey})\n*作り物のキャプション*`);

    const html = (await fetchVisitor(OPEN_SLUG, AS_HTML)).text;
    expect(html).toContain(`<img src="/projects/${OPEN_SLUG}/media/${bodyKey}" alt="作り物の図"/>`);
    expect(html).toContain(`src="/projects/${OPEN_SLUG}/media/${cardKey}"`);
    expect(html).not.toContain(unusedKey);

    for (const key of [bodyKey, cardKey]) {
      const res = await fetchMedia(OPEN_SLUG, key);
      expect(res.status).toBe(200);
      expect(res.headers.get('content-type')).toBe('image/png');
      expect(new Uint8Array(await res.arrayBuffer())).toEqual(PNG);
    }
    await expectHidden(await fetchMedia(OPEN_SLUG, unusedKey));
    // ほかの実績の識別子からは、同じ画像を返さない
    await expectHidden(await fetchMedia(DRAFT_SLUG, bodyKey));
  });

  it('共有したときの画像は、秘匿化しない実績の代表画像で、秘匿化した実績ではサイト共通の画像', async () => {
    const key = await upload(openId, { asCard: true });
    const open = (await fetchVisitor(OPEN_SLUG, AS_HTML)).text;
    for (const name of ['property="og:image"', 'name="twitter:image"'])
      expect(open).toMatch(
        new RegExp(`<meta ${name} content="[^"]*/projects/${OPEN_SLUG}/media/${key}"`),
      );

    const maskedKey = await upload(maskedMediaId, { asCard: true });
    const masked = (await fetchVisitor(MASKED_MEDIA_SLUG, AS_HTML)).text;
    expect(masked).toMatch(/<meta property="og:image" content="[^"]*\/opengraph-image/);
    expect(masked).not.toContain(maskedKey);
  });

  it('実績のページと画像は、検索エンジンに載せない（noindex）', async () => {
    const key = await upload(openId);
    await setBody(openId, `![作り物の図](media:${key})`);

    const html = (await fetchVisitor(OPEN_SLUG, AS_HTML)).text;
    expect(html).toMatch(/<meta name="robots" content="noindex"\s*\/?>/);

    const res = await fetchMedia(OPEN_SLUG, key);
    expect(res.status).toBe(200);
    expect(res.headers.get('x-robots-tag')).toBe('noindex');
  });

  it.each([
    ['HTML', AS_HTML],
    ['RSC', AS_RSC],
  ])(
    '秘匿化しない実績の本文の外の URL の画像を img で出し、すぐ下の行をキャプションにする。置き場の画像も並べて出す（%s）',
    async (_, as) => {
      const key = await upload(openId);
      await setBody(
        openId,
        [
          `![作り物の外の図](${EXTERNAL_IMAGE_URL})\n*作り物の外のキャプション*`,
          `![作り物の置き場の図](media:${key})`,
          `- ![作り物のリストの図](media:${key})`,
        ].join('\n\n'),
      );
      const { status, text } = await fetchVisitor(OPEN_SLUG, as);
      expect(status).toBe(200);
      expect(text).toContain(EXTERNAL_IMAGE_URL);
      expect(text).toContain('作り物の外のキャプション');
      expect(text).toContain(`/projects/${OPEN_SLUG}/media/${key}`);
      if (as === AS_HTML) {
        expect(text).toContain(
          `<img src="${EXTERNAL_IMAGE_URL}" alt="作り物の外の図" loading="lazy" decoding="async" referrerPolicy="no-referrer"/></button><figcaption><p><em>作り物の外のキャプション</em></p></figcaption></figure>`,
        );
        expect(text).toContain(
          `<img src="/projects/${OPEN_SLUG}/media/${key}" alt="作り物の置き場の図"/></button></figure>`,
        );
        expect(text).toContain(
          `<img src="/projects/${OPEN_SLUG}/media/${key}" alt="作り物のリストの図"/>`,
        );
      }
    },
  );

  it('秘匿化した実績の画像は、本文が指し代表画像でも 404 で、本文も画像のキーも応答に含めない', async () => {
    const key = await upload(maskedMediaId, { asCard: true });
    await setBody(
      maskedMediaId,
      `${MASKED_BODY}\n\n![隠す図](media:${key})\n\n![隠す外の図](${EXTERNAL_IMAGE_URL})`,
    );

    await expectHidden(await fetchMedia(MASKED_MEDIA_SLUG, key));
    for (const as of [AS_HTML, AS_RSC]) {
      const { status, text } = await fetchVisitor(MASKED_MEDIA_SLUG, as);
      expect(status).toBe(200);
      expect(text).not.toContain(MASKED_BODY);
      expect(text).not.toContain(key);
      expect(text).not.toContain(EXTERNAL_IMAGE_URL);
    }
  });

  it('サイトに載せない実績の画像は 404', async () => {
    const key = await upload(draftId, { asCard: true });
    await setBody(draftId, `![図](media:${key})`);
    await expectHidden(await fetchMedia(DRAFT_SLUG, key));
  });

  it('並べる画像は、秘匿化しない実績でだけ返し、秘匿化した実績と載せない実績では 404（issue #519）', async () => {
    const res = await fetchMedia(OPEN_SLUG, await uploadListed(openId));
    expect(res.status).toBe(200);
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(PNG);

    await expectHidden(await fetchMedia(DRAFT_SLUG, await uploadListed(draftId)));

    const key = await uploadListed(maskedMediaId);
    await expectHidden(await fetchMedia(MASKED_MEDIA_SLUG, key));
    for (const as of [AS_HTML, AS_RSC]) {
      const { status, text } = await fetchVisitor(MASKED_MEDIA_SLUG, as);
      expect(status).toBe(200);
      for (const value of [key, LISTED.alt, LISTED.caption]) expect(text).not.toContain(value);
    }
  });

  it('形の違うキーは 404', async () => {
    await expectHidden(await fetchMedia(OPEN_SLUG, 'not-a-uuid'));
  });
});

// 詳細ページはキャッシュに載るため、ほかの項目の題を入れると、秘匿化した後も元の題が残りうる（#569）
describe('直近のアクティビティ', () => {
  it.each([
    ['HTML', AS_HTML],
    ['RSC', AS_RSC],
  ])('note と実績の詳細ページ（%s）には、一覧の項目を入れない', async (as, { headers, query }) => {
    const slug = `masking-recent-${as.toLowerCase()}`;
    const { id } = await insertNote(ctx.db, { slug });
    await publishNoteRow(ctx.db, id);
    for (const path of [`/notes/${slug}`, `/projects/${UNMASKED.slug}`]) {
      const res = await ctx.server.fetch(`${path}${query}`, { headers });
      expect(res.status, path).toBe(200);
      expect(await res.text(), path).not.toContain(CAREER_ORGANIZATION);
    }
  });

  it('開いた後に読む経路は、秘匿化した題で返し、どのキャッシュにも残さない', async () => {
    const res = await ctx.server.fetch('/activities/recent', { headers: SENDER });
    expect(res.status).toBe(200);
    expect(isNoStore(res.headers)).toBe(true);
    const text = await res.text();
    expect(text).toContain(UNMASKED.title);
    expect(text).toContain(CAREER_ORGANIZATION);
    expect(text).toContain(SHOWN.title);
    expectNoHiddenValues(text);
  });

  it('開いた後に読む経路は、同じ送り手の要求が上限を超えると断る', async () => {
    const headers = { 'cf-connecting-ip': '192.0.2.2' };
    // 数える 1 分の区切りをまたいでも超えるよう、上限（wrangler.jsonc）の 2 倍より多く送る
    const statuses: number[] = [];
    for (let count = 0; count <= 120 && !statuses.includes(429); count++) {
      const res = await ctx.server.fetch('/activities/recent', { headers });
      await res.arrayBuffer();
      statuses.push(res.status);
    }
    expect(statuses[0]).toBe(200);
    expect(statuses.at(-1)).toBe(429);
  });
});

describe('秘匿化を切り替えた直後の要求（FR-043）', () => {
  const authorHeaders = async () => ({ 'cf-access-jwt-assertion': await ctx.signAuthorJwt() });

  /** オーナーとして、JavaScript なしのブラウザと同じ形で編集のフォームを送る */
  const submitEdit = async (id: number, values: Record<string, string>) => {
    const uid = await uidOf(ctx.db, 'project', id);
    const path = `/dash/projects?selected=${uid}`;
    const page = await ctx.server.fetch(path, { headers: await authorHeaders() });
    expect(page.status).toBe(200);
    const { body, contentType } = await encodeForm(readActionFields(await page.text()), {
      projectUid: uid,
      ...(await readProjectFormValues(ctx.db, id)),
      ...values,
    });
    const res = await ctx.server.fetch(path, {
      method: 'POST',
      body,
      headers: { ...(await authorHeaders()), 'content-type': contentType },
      redirect: 'manual',
    });
    await res.arrayBuffer();
    expect(res.status).toBe(303);
  };

  const slugOf = async (id: number) =>
    (
      await ctx.db
        .prepare('SELECT slug FROM project WHERE id = ?')
        .bind(id)
        .first<{ slug: string }>()
    )?.slug ?? '';

  it('秘匿化に切り替えると、古い識別子は 404 になり、新しい識別子は秘匿化した値で出る', async () => {
    const oldSlug = await slugOf(toggleId);
    await submitEdit(toggleId, { isMasked: '1' });
    const newSlug = await slugOf(toggleId);
    expect(newSlug).not.toBe(oldSlug);

    expect((await fetchVisitor(oldSlug, AS_HTML)).status).toBe(404);
    const { status, text } = await fetchVisitor(newSlug, AS_HTML);
    expect(status).toBe(200);
    expect(text).toContain('切り替える秘匿化した題');
    expect(text).not.toContain('切り替える作り物のアプリ');
    expect(text).not.toContain(TOGGLE_ORGANIZATION);

    const recent = await (await ctx.server.fetch('/activities/recent', { headers: SENDER })).text();
    expect(recent).toContain('切り替える秘匿化した題');
    expect(recent).not.toContain('切り替える作り物のアプリ');
  });

  // このファイルの最後に置く。秘匿化した実績を、秘匿化しない実績に変える
  it('秘匿化を外すと、同じ識別子で実際の値が出る', async () => {
    await submitEdit(maskedId, { isMasked: '0' });
    expect(await slugOf(maskedId)).toBe(MASKED_SLUG);
    const { text } = await fetchVisitor(MASKED_SLUG, AS_HTML);
    expect(text).toContain(HIDDEN.title);
    expect(text).toContain(HIDDEN.organizationName);
  });
});
