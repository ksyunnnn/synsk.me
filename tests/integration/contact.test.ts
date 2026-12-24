import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { insertLifeEvent } from '../support/activity-rows';
import { insertOrganization, insertProject } from '../support/career-and-project-rows';
import { insertContactDeliveries, readContactDeliveries } from '../support/contact-rows';
import { insertNote, publishNoteRow } from '../support/note-rows';
import { insertResume } from '../support/resume-rows';
import { startTestServer, type TestServer } from './support/d1';
import { encodeForm, readActionFields } from './support/form';

/**
 * 問い合わせ導線を、本番のビルド出力に対して確かめる（specs/006-contact）。メールの中身と、
 * 送らない条件は tests/unit/contact.test.ts が確かめる。手元の workerd はメールを外へ送らない
 */

const TITLES = { hidden: '隠す作り物の実績', masked: '秘匿化した作り物の実績' };
const VALUES = {
  name: '作り物の名前 7391',
  contact: 'visitor-7391@example.com',
  body: '作り物の内容 7391',
};

let ctx: TestServer;
/** 送り手ごとの上限に掛からないよう、送るたびに変える */
let sender = 0;

beforeAll(async () => {
  ctx = await startTestServer({
    seed: async (db) => {
      const organizationId = await insertOrganization(db);
      await insertProject(db, {
        organizationId,
        slug: 'contact-masked',
        title: TITLES.hidden,
        titleMasked: TITLES.masked,
        isMasked: true,
        status: 'published',
      });
      const note = await insertNote(db, { slug: 'contact-note', title: '作り物の公開の note' });
      await publishNoteRow(db, note.id);
      await insertNote(db, { slug: 'contact-draft', title: '作り物の下書きの note' });
      await insertLifeEvent(db, 'contact-life-event');
      await insertResume(db, { slug: 'contact-resume', status: 'published' });
    },
  });
}, 60_000);

afterAll(async () => {
  await ctx?.close();
});

beforeEach(async () => {
  await ctx.db.exec('DELETE FROM contact_delivery');
});

const open = async (from?: string) => {
  const path = from === undefined ? '/contact' : `/contact?${new URLSearchParams({ from })}`;
  const res = await ctx.server.fetch(path);
  expect(res.status).toBe(200);
  return { path, html: await res.text() };
};

/** 画面の文字。タグと、React が文字の間に置くコメントを除く */
const visibleText = (html: string) => html.replaceAll(/<[^>]*>/g, '');

/** 画面に出る言葉（src/features/contact/components/contact-copy.ts） */
const SHOWN = {
  /** 読んでいたページのカードの題名 */
  pageCard: (title: string) => `class="ct-ref-title">${title}<`,
  confirm: (contact: string) => `返事は、${contact} に送ります。`,
  sent: '届きました。',
  failed: 'うまく送れませんでした。',
  bodyRequired: 'まだ何も書かれていません。',
};

/** JavaScript なしのブラウザと同じ形で送り、描き直された画面を返す */
const send = async (
  { path, html }: Awaited<ReturnType<typeof open>>,
  values: Record<string, string>,
  ip = `192.0.2.${(sender += 1)}`,
) => {
  const { body, contentType } = await encodeForm(readActionFields(html), values);
  const res = await ctx.server.fetch(path, {
    method: 'POST',
    body,
    headers: { 'content-type': contentType, 'cf-connecting-ip': ip },
    redirect: 'manual',
  });
  expect(res.status).toBe(200);
  return res.text();
};

describe('来たページで変わる中身（FR-002・FR-003・FR-012〜FR-016・SC-006）', () => {
  it.each([
    ['/', 'トップ'],
    ['/about', 'about'],
    ['/activities', 'activity'],
    ['/projects/contact-masked', TITLES.masked],
    ['/notes/contact-note', '作り物の公開の note'],
    ['/resume', '職務経歴書'],
    ['/lab/delay-visuals/v5', '実験ページ delay-visuals/v5'],
  ])('%s から来ると、「%s」のカードが出る', async (from, title) => {
    const { html } = await open(from);
    expect(html).toContain(SHOWN.pageCard(title));
    expect(html).not.toContain(TITLES.hidden);
  });

  it.each([undefined, '/notes/contact-draft', '/notes/missing', '/lab/missing', '/dash'])(
    '%s では、対象のページを示さずに成り立つ',
    async (from) => {
      const { html } = await open(from);
      expect(html).not.toContain('class="ct-ref-title"');
      expect(html).not.toContain('作り物の下書きの note');
    },
  );
});

describe('入口（FR-001・FR-016）', () => {
  it.each([
    ['/', '/'],
    ['/about', '/about'],
    ['/activities', '/activities'],
    ['/projects/contact-masked', '/projects/contact-masked'],
    ['/notes/contact-note', '/notes/contact-note'],
    ['/life-events/contact-life-event', '/life-events/contact-life-event'],
    ['/resume/contact-resume', '/resume'],
    ['/lab', '/lab'],
    ['/lab/delay-visuals/v5', '/lab/delay-visuals/v5'],
    ['/delay-visuals', '/lab/delay-visuals/v5'],
  ])('%s に、%s から来たと分かる入口がある', async (path, from) => {
    const html = await (await ctx.server.fetch(path)).text();
    expect(html).toContain(`href="/contact?${new URLSearchParams({ from })}"`);
  });
});

describe('送る', () => {
  it('連絡先を書くと、連絡先を確かめてから届き、記録に書いた値を残さない（FR-010・FR-018・FR-031・SC-005）', async () => {
    const page = await open('/projects/contact-masked');
    const values = { ...VALUES, page: '/projects/contact-masked', withPage: 'on' };
    const confirm = await send(page, values);
    expect(visibleText(confirm)).toContain(SHOWN.confirm(VALUES.contact));
    expect(confirm).toContain(VALUES.body);
    expect(await readContactDeliveries(ctx.db)).toEqual([]);

    const sent = await send(page, { ...values, confirmedContact: VALUES.contact });
    expect(visibleText(sent)).toContain(SHOWN.sent);
    expect(visibleText(sent)).toContain(VALUES.contact);
    const rows = await readContactDeliveries(ctx.db);
    expect(rows).toMatchObject([{ source: 'project', status: 'sent' }]);
    expect(rows[0]?.external_id).toBeTruthy();
    expect(JSON.stringify(rows)).not.toContain('7391');
  });

  it('連絡先が無ければ本文だけで届き、送った後の画面から連絡先を後から足せる（FR-006）', async () => {
    const { path, html } = await open('/notes/contact-note');
    const sent = await send(
      { path, html },
      {
        body: VALUES.body,
        page: '/notes/contact-note',
        withPage: 'on',
      },
    );
    expect(visibleText(sent)).toContain(SHOWN.sent);
    const [first] = await readContactDeliveries(ctx.db);
    expect(first).toMatchObject({ source: 'note', status: 'sent' });

    const later = await send(
      { path, html: sent },
      {
        followUpOf: first?.reference ?? '',
        contact: VALUES.contact,
        page: '/notes/contact-note',
        withPage: 'on',
      },
    );
    expect(visibleText(later)).toContain(VALUES.contact);
    expect(await readContactDeliveries(ctx.db)).toHaveLength(2);
  });

  it.each([
    ['直接開いた', { page: '', withPage: 'on' }, 'direct'],
    ['訪問者が外した', { page: '/about' }, 'removed'],
    ['下書きの note を指した', { page: '/notes/contact-draft', withPage: 'on' }, 'unverified'],
    [
      'life event から来た',
      { page: '/life-events/contact-life-event', withPage: 'on' },
      'life-event',
    ],
    ['職務経歴書から来た', { page: '/resume/contact-resume', withPage: 'on' }, 'resume'],
  ])('%sことが記録で分かる（SC-008）', async (_, values, source) => {
    const html = await send(await open(), { body: VALUES.body, ...values });
    expect(visibleText(html)).toContain(SHOWN.sent);
    expect(await readContactDeliveries(ctx.db)).toMatchObject([{ source }]);
  });

  it('必須の欄が空なら送らず、書いた値を残す（FR-011）', async () => {
    const html = await send(await open(), { ...VALUES, body: '' });
    expect(visibleText(html)).toContain(SHOWN.bodyRequired);
    expect(html).toContain(VALUES.contact);
    expect(await readContactDeliveries(ctx.db)).toEqual([]);
  });

  it('1 日の上限に達すると送らず、書いた値を残して DM を案内する（FR-019・FR-024・SC-004）', async () => {
    await insertContactDeliveries(ctx.db, 50, new Date().toISOString());
    const html = await send(await open(), { body: VALUES.body });
    expect(visibleText(html)).toContain(SHOWN.failed);
    expect(html).toContain(VALUES.body);
    expect(html).toContain('https://m.me/ksyunnnn');
    expect(html).toContain('https://x.com/ksyunnnn');
    expect((await readContactDeliveries(ctx.db))[0]).toMatchObject({
      status: 'failed',
      failure_reason: 'daily-limit',
    });
  });

  it('同じ送り手が続けて送ると、上限で止まる（FR-024）', async () => {
    const page = await open();
    const results: string[] = [];
    for (let i = 0; i < 8; i += 1)
      results.push(await send(page, { body: VALUES.body }, '198.51.100.1'));
    expect(visibleText(results.at(0) ?? '')).toContain(SHOWN.sent);
    expect(visibleText(results.at(-1) ?? '')).toContain(SHOWN.failed);
  });

  it('自動のプログラムが続けて送っても、同じ送り手の記録は増え続けない（FR-024・FR-031）', async () => {
    const page = await open();
    // 数える期間（60 秒）の境目をまたいでも、上限の 2 倍（10 件）より多くは残らない
    for (let i = 0; i < 12; i += 1)
      await send(page, { body: VALUES.body, website: 'https://example.com' }, '198.51.100.2');
    const rows = await readContactDeliveries(ctx.db);
    expect(rows.length).toBeLessThanOrEqual(10);
    expect(new Set(rows.map((row) => row.failure_reason))).toEqual(new Set(['bot']));
  });
});

it('送信の記録が管理画面に出て、書いた値は出ない（FR-033）', async () => {
  await send(await open(), {
    name: VALUES.name,
    body: VALUES.body,
    page: '/projects/contact-masked',
    withPage: 'on',
  });
  const [row] = await readContactDeliveries(ctx.db);
  const res = await ctx.server.fetch('/dash/contacts', {
    headers: { 'cf-access-jwt-assertion': await ctx.signAuthorJwt() },
  });
  const html = await res.text();
  expect(html).toContain(row?.reference);
  expect(html).toContain('href="/projects/contact-masked"');
  expect(html).toContain(TITLES.masked);
  expect(html).not.toContain(TITLES.hidden);
  expect(html).not.toContain('7391');
});

it('問い合わせ画面から、プライバシーのページへ進める（FR-032）', async () => {
  expect((await open()).html).toContain('href="/privacy"');
  const res = await ctx.server.fetch('/privacy');
  expect(res.status).toBe(200);
  expect(await res.text()).toContain('返事のためだけに使います');
});
