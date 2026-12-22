import { describe, expect, it, vi } from 'vitest';
import {
  sendContact,
  type ContactDeps,
  type ContactSubmission,
} from '@/features/contact/application/send-contact';
import {
  buildContactMail,
  contactHref,
  createReference,
  parseContactPage,
  readContactForm,
  type ContactSource,
  type ContactValues,
} from '@/features/contact/domain/contact';
import { createMailSender } from '@/features/contact/server/send-mail';

const values = (overrides: Partial<ContactValues> = {}): ContactValues => ({
  name: '作り物の名前',
  contact: 'visitor@example.com',
  body: '作り物の内容',
  page: '',
  withPage: true,
  followUpOf: '',
  ...overrides,
});

describe('対象のページの経路', () => {
  it.each([
    ['/', { type: 'home' }],
    ['/about', { type: 'about' }],
    ['/activities', { type: 'activities' }],
    ['/projects/a-1', { type: 'project', slug: 'a-1' }],
    ['/notes/a-1', { type: 'note', slug: 'a-1' }],
    ['/life-events/a-1', { type: 'life-event', slug: 'a-1' }],
    ['/resume', { type: 'resume', slug: null }],
    ['/resume/a-1', { type: 'resume', slug: 'a-1' }],
    ['/lab', { type: 'lab', path: '/lab' }],
    ['/lab/x/v1', { type: 'lab', path: '/lab/x/v1' }],
  ])('%s を読む', (path, ref) => {
    expect(parseContactPage(path)).toEqual(ref);
  });

  it.each([
    '',
    '/dash',
    '/notes',
    '/notes/A',
    '/notes/a/media',
    '/constructor/a',
    '//example.com/a',
    'https://example.com/notes/a',
  ])('公開ページの形でない %j は読まない', (path) => {
    expect(parseContactPage(path)).toBeNull();
  });

  it('職務経歴書の入口は、識別子を URL に載せない（FR-016）', () => {
    expect(contactHref('/resume/secret-slug')).toBe('/contact?from=%2Fresume');
    expect(contactHref('/notes/a-1')).toBe('/contact?from=%2Fnotes%2Fa-1');
  });
});

describe('オーナーへ送るメール', () => {
  const page: ContactSource = {
    status: 'page',
    page: { type: 'note', title: '作り物の\r\n題', path: '/notes/a-1' },
  };
  const build = (input: ContactValues, source: ContactSource) =>
    buildContactMail(input, source, { reference: 'K7QM', origin: 'https://synsk.me' });

  it('件名は題名と照合 ID だけを 1 行で持ち、本文に書かれた値とページの URL が入る（FR-020・FR-030）', () => {
    const mail = build(values(), page);
    expect(mail.subject).toBe('「作り物の 題」について [K7QM]');
    for (const text of [
      '作り物の名前',
      'visitor@example.com',
      '作り物の内容',
      'https://synsk.me/notes/a-1',
    ])
      expect(mail.text).toContain(text);
  });

  it.each([
    ['direct', '直接開いた'],
    ['removed', '訪問者が外した'],
    ['unverified', '確かめられなかった'],
  ] as const)('対象のページが無い理由（%s）が分かり、件名の題名を省く', (status, text) => {
    const mail = build(values({ name: '', contact: '' }), { status });
    expect(mail.subject).toBe('[K7QM]');
    expect(mail.text).toContain(text);
    expect(mail.text.match(/（書かれていない）/g)).toHaveLength(2);
  });

  it.each([
    ['visitor@example.com', 'visitor@example.com'],
    [' visitor@example.com ', 'visitor@example.com'],
    ['X @example', null],
    ['メール→a@example.com', null],
    ['a..b@example.com', null],
    ['a@例え.jp', null],
    ['a@example.com, b@example.com', null],
    ['a@example.com\r\nBcc: b@example.com', null],
  ])('連絡先 %j の返信先は %j（FR-021・FR-023）', (contact, replyTo) => {
    expect(build(values({ contact }), page).replyTo).toBe(replyTo);
  });

  it('後から足す連絡先は、先に送った問い合わせの照合 ID を件名と本文に持ち、本文は持たない', () => {
    const mail = build(values({ followUpOf: 'AB23', body: '' }), page);
    expect(mail.subject).toBe('「作り物の 題」について [AB23] の連絡先 [K7QM]');
    expect(mail.text).toContain('[AB23] で送った問い合わせの連絡先です。');
    expect(mail.text).toContain('visitor@example.com');
  });

  it('照合 ID は紛らわしい文字を含まない 4 文字', () => {
    expect(createReference(() => 0)).toBe('2222');
    expect(createReference(() => 0.999999)).toBe('ZZZZ');
  });
});

describe('送る', () => {
  const NOW = new Date('2026-12-19T00:00:00.000Z');

  const setup = (overrides: Partial<ContactDeps> = {}) => {
    const deps = {
      allowSend: vi.fn(async () => true),
      allowReject: vi.fn(async () => true),
      resolvePage: vi.fn(async () => ({
        type: 'note' as const,
        title: '作り物の題',
        path: '/notes/a-1',
      })),
      deliveries: {
        start: vi.fn(async () => ({ id: 1, reference: 'K7QM' })),
        finish: vi.fn(async () => undefined),
        reject: vi.fn(async () => undefined),
        list: async () => [],
      },
      sendMail: vi.fn(async () => ({ status: 'sent' as const, externalId: 'mail-1' })),
      origin: 'https://synsk.me',
      ...overrides,
    };
    const send = (input: Partial<ContactValues> = {}, rest: Partial<ContactSubmission> = {}) =>
      sendContact(
        deps,
        {
          values: values(input),
          confirmedContact: 'visitor@example.com',
          trap: '',
          senderKey: '192.0.2.1',
          ...rest,
        },
        NOW,
      );
    return { deps, send };
  };

  it('連絡先を確かめた問い合わせを送り、結果を記録する', async () => {
    const { deps, send } = setup();
    expect(await send()).toEqual({
      status: 'sent',
      values: { contact: 'visitor@example.com', page: '', withPage: true },
      reference: 'K7QM',
    });
    expect(deps.sendMail).toHaveBeenCalledOnce();
    expect(deps.deliveries.finish).toHaveBeenCalledWith(1, {
      status: 'sent',
      externalId: 'mail-1',
    });
  });

  it('記録に、名前・連絡先・内容を渡さない（FR-022）', async () => {
    const { deps, send } = setup();
    await send();
    expect(deps.deliveries.start).toHaveBeenCalledWith({ source: { status: 'direct' }, now: NOW });
  });

  it('連絡先が無ければ、本文だけで、確認を挟まずに送れる（FR-006・SC-002）', async () => {
    const { send } = setup();
    const result = await send({ name: '', contact: '' }, { confirmedContact: '' });
    expect(result.status).toBe('sent');
  });

  it('後から足す連絡先は、本文が無くても確認を挟まずに送れ、先に送った照合 ID を返す', async () => {
    const { send } = setup();
    expect(await send({ followUpOf: 'AB23', body: '' }, { confirmedContact: '' })).toMatchObject({
      status: 'sent',
      reference: 'AB23',
    });
    expect((await send({ followUpOf: 'AB23', body: '', contact: '' })).status).toBe('invalid');
  });

  it.each([
    ['まだ確かめていない', ''],
    ['確かめた後に書き換えた', 'old@example.com'],
  ])('連絡先を%sとき、送らずに確かめてもらう（FR-010）', async (_, confirmedContact) => {
    const { deps, send } = setup();
    expect(await send({}, { confirmedContact })).toEqual({ status: 'confirm', values: values() });
    expect(deps.sendMail).not.toHaveBeenCalled();
  });

  it('必須の欄が空か、文字数の上限を超えるとき、送らずに欄と理由を返す（FR-009・FR-011）', async () => {
    const { deps, send } = setup();
    expect(await send({ name: ' ', contact: '', body: 'あ'.repeat(5001) })).toMatchObject({
      status: 'invalid',
      errors: { body: 'too-long' },
    });
    expect(deps.sendMail).not.toHaveBeenCalled();
  });

  it.each([
    ['上限を超えた', { allowSend: async () => false }, {}, 'rate-limited'],
    ['送り手が分からない', {}, { senderKey: null }, 'sender-unknown'],
    ['見えない欄が埋まっている', {}, { trap: 'https://example.com' }, 'bot'],
  ])(
    '%sとき、送らずに書いた値を返し、理由を残す（FR-019・FR-024・FR-031）',
    async (_, overrides, rest, reason) => {
      const { deps, send } = setup(overrides);
      expect(await send({}, rest)).toEqual({
        status: 'failed',
        values: values(),
        isConfirmed: true,
      });
      expect(deps.sendMail).not.toHaveBeenCalled();
      expect(deps.deliveries.reject).toHaveBeenCalledWith({
        source: { status: 'direct' },
        reason,
        now: NOW,
      });
    },
  );

  it.each([
    ['見えない欄が埋まっている', { trap: 'https://example.com' }],
    ['送り手が分からない', { senderKey: null }],
    ['送り手ごとの上限を超えた', {}],
  ])('%s送信が続いたら、記録も対象のページの読み取りもしない（FR-024）', async (_, rest) => {
    const { deps, send } = setup({ allowSend: async () => false, allowReject: async () => false });
    expect((await send({ page: '/notes/a-1' }, rest)).status).toBe('failed');
    expect(deps.resolvePage).not.toHaveBeenCalled();
    expect(deps.deliveries.start).not.toHaveBeenCalled();
    expect(deps.deliveries.reject).not.toHaveBeenCalled();
  });

  it('直す所を示すときと連絡先を確かめるときは、送り手ごとの上限に数えない（FR-010・FR-011）', async () => {
    const { deps, send } = setup();
    await send({ body: '' });
    await send({}, { confirmedContact: '' });
    expect(deps.allowSend).not.toHaveBeenCalled();
    expect(deps.allowReject).not.toHaveBeenCalled();
  });

  it('ブラウザが改行を 2 文字で送っても、改行を 1 文字と数える（FR-011）', async () => {
    const formData = new FormData();
    formData.set('body', 'あ\r\n'.repeat(2500));
    const { values: read } = readContactForm(formData);
    expect(read.body).toBe('あ\n'.repeat(2500));
    expect((await setup().send(read)).status).toBe('sent');
    expect((await setup().send({ ...read, body: `${read.body}あ` })).status).toBe('invalid');
  });

  it('1 日の上限に達したとき、送らずに理由を残す（FR-024）', async () => {
    const { deps, send } = setup();
    deps.deliveries.start = vi.fn(async () => null) as never;
    expect((await send()).status).toBe('failed');
    expect(deps.sendMail).not.toHaveBeenCalled();
    expect(deps.deliveries.reject).toHaveBeenCalledWith(
      expect.objectContaining({ reason: 'daily-limit' }),
    );
  });

  it('記録を作れないとき、送らない（FR-024）', async () => {
    const { deps, send } = setup();
    deps.deliveries.start = vi.fn(async () => {
      throw new Error('D1');
    });
    expect((await send()).status).toBe('failed');
    expect(deps.sendMail).not.toHaveBeenCalled();
  });

  it('メールを送れないとき、理由を記録して書いた値を返す（FR-019・FR-031）', async () => {
    const outcome = { status: 'failed' as const, reason: 'E_DELIVERY_FAILED' };
    const { deps, send } = setup({ sendMail: async () => outcome });
    expect(await send()).toEqual({ status: 'failed', values: values(), isConfirmed: true });
    expect(deps.deliveries.finish).toHaveBeenCalledWith(1, outcome);
  });

  it('連絡先が無い送信に失敗しても、連絡先を確かめたことにしない（FR-010）', async () => {
    const { send } = setup({ allowSend: async () => false });
    expect(await send({ contact: '' }, { confirmedContact: '' })).toMatchObject({
      status: 'failed',
      isConfirmed: false,
    });
  });

  it.each([
    ['外した', { withPage: false }, {}, 'removed'],
    ['公開ページでない', { page: '/dash' }, {}, 'unverified'],
    ['訪問者が読めない', {}, { resolvePage: async () => null }, 'unverified'],
    [
      '引くのに失敗した',
      {},
      {
        resolvePage: async () => {
          throw new Error('D1');
        },
      },
      'unverified',
    ],
    ['確かめられた', {}, {}, 'note'],
  ])(
    '対象のページを%sとき、届けて来た所を記録する（FR-014）',
    async (_, input, overrides, source) => {
      const { deps, send } = setup(overrides);
      expect((await send({ page: '/notes/a-1', ...input })).status).toBe('sent');
      expect(deps.deliveries.start).toHaveBeenCalledWith(
        expect.objectContaining({
          source:
            source === 'note'
              ? { status: 'page', page: { type: 'note', title: '作り物の題', path: '/notes/a-1' } }
              : { status: source },
        }),
      );
    },
  );
});

describe('メールの送信の仕組み', () => {
  const mail = { subject: '件名', text: '本文', replyTo: null };
  const bindingThatThrows = (error: unknown) =>
    ({
      send: async () => {
        throw error;
      },
    }) as unknown as SendEmail;

  it.each([
    ['宛先が無い', undefined, 'not-configured'],
    [
      '符号を持つ失敗',
      Object.assign(new Error('owner@example.com'), { code: 'E_RATE_LIMIT_EXCEEDED' }),
      'E_RATE_LIMIT_EXCEEDED',
    ],
    ['符号を持たない失敗', new Error('owner@example.com'), 'unknown'],
  ])('%sとき、宛先を含まない理由を返す', async (_, error, reason) => {
    const send = createMailSender(
      bindingThatThrows(error),
      error === undefined ? undefined : 'owner@example.com',
    );
    expect(await send(mail)).toEqual({ status: 'failed', reason });
  });
});
