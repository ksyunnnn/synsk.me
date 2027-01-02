import { describe, expect, it } from 'vitest';
import {
  NOTE_CARD_IMAGES,
  NOTE_STATUSES,
  checkPublishable,
  parseCardImageChoice,
  checkSlugChange,
  hasUnpublishedRevision,
  isVisibleToVisitors,
  parseFirstParagraphAsDescription,
  parseNoteInput,
  parseTags,
  summaryOf,
  toNoteFormValues,
  type NoteFormValues,
} from '@/features/note/domain/note';

/**
 * note の domain の決まり（specs/003-note/spec.md の FR-002・FR-003・FR-005・FR-010・FR-011）。
 * 識別子の形そのものは tests/unit/slug.test.ts が持つ
 */

const values = (overrides: Partial<NoteFormValues> = {}): NoteFormValues => ({
  slug: 'sample-note',
  title: '作り物の題',
  description: '',
  body: '作り物の本文',
  tags: '',
  ...overrides,
});

describe('値の並び', () => {
  it('状態は下書きと公開（FR-010）', () => {
    expect(NOTE_STATUSES).toEqual(['draft', 'published']);
  });

  it('代表画像の出どころは、その note の画像と note 用のサイト共通の画像の 2 つ（FR-024）', () => {
    expect(NOTE_CARD_IMAGES).toEqual(['media', 'site']);
  });
});

describe('parseCardImageChoice（FR-024）', () => {
  it('site と、その note の画像の値を読む', () => {
    expect(parseCardImageChoice('site')).toEqual({ kind: 'site' });
    expect(parseCardImageChoice('media:00000000-0000-4000-8000-000000000000')).toEqual({
      kind: 'media',
      storageKey: '00000000-0000-4000-8000-000000000000',
    });
  });

  it('自動で作る画像（generated）は選べない', () => {
    expect(parseCardImageChoice('generated')).toBeNull();
  });
});

describe('parseNoteInput', () => {
  it('説明文の文字数では保存を止めない（公開のときに確かめる）', () => {
    expect(parseNoteInput(values({ description: 'あ'.repeat(41) })).ok).toBe(true);
  });

  it('題の前後の空白を除き、説明文の空を null にし、本文の改行を揃える', () => {
    expect(
      parseNoteInput(values({ title: '  作り物の題 ', description: ' ', body: '1行目\r\n2行目' })),
    ).toEqual({
      ok: true,
      input: {
        slug: 'sample-note',
        title: '作り物の題',
        description: null,
        body: '1行目\n2行目',
        tags: [],
      },
    });
  });

  it('題が空でも保存できる（公開は checkPublishable が止める）', () => {
    expect(parseNoteInput(values({ title: '' })).ok).toBe(true);
  });

  it('200 文字の題を通し、201 文字の題を拒む（FR-005）', () => {
    expect(parseNoteInput(values({ title: 'あ'.repeat(200) })).ok).toBe(true);
    expect(parseNoteInput(values({ title: 'あ'.repeat(201) }))).toEqual({
      ok: false,
      errors: { title: 'too-long' },
    });
  });

  it('題の長さは SQLite と同じく文字の数で数える', () => {
    expect(parseNoteInput(values({ title: '😀'.repeat(200) })).ok).toBe(true);
  });

  it('100,000 文字の本文を通し、100,001 文字の本文を拒む（FR-005）', () => {
    expect(parseNoteInput(values({ body: 'a'.repeat(100_000) })).ok).toBe(true);
    expect(parseNoteInput(values({ body: 'a'.repeat(100_001) }))).toEqual({
      ok: false,
      errors: { body: 'too-long' },
    });
  });

  it.each([
    ['空', '', 'missing'],
    ['101 文字', 'a'.repeat(101), 'invalid'],
    ['大文字', 'Sample-Note', 'invalid'],
    ['空白', 'sample note', 'invalid'],
  ])('識別子が%sなら拒む（FR-002）', (_label, slug, error) => {
    expect(parseNoteInput(values({ slug }))).toEqual({ ok: false, errors: { slug: error } });
  });
});

describe('parseTags', () => {
  it('読点・半角のカンマ・全角のカンマで区切り、前後の空白を除き、空を捨てる', () => {
    expect(parseTags(' 設計、Next.js ,, ，デザイン 、 ')).toEqual(['設計', 'Next.js', 'デザイン']);
  });

  it('同じ名前は最初の 1 つだけを残し、入力した順を保つ', () => {
    expect(parseTags('b、a、b、c、a')).toEqual(['b', 'a', 'c']);
  });

  it('空の入力はタグを持たない', () => {
    expect(parseTags('')).toEqual([]);
    expect(parseTags('　、 ')).toEqual([]);
  });

  it('フォームの入力のタグを読む', () => {
    expect(parseNoteInput(values({ tags: '設計,デザイン' }))).toMatchObject({
      ok: true,
      input: { tags: ['設計', 'デザイン'] },
    });
  });
});

describe('checkSlugChange（FR-003）', () => {
  it('一度も公開していない note の識別子は変えられる', () => {
    expect(checkSlugChange({ slug: 'before', publishedAt: null }, 'after')).toBeNull();
  });

  it('公開したことのある note の識別子の書き換えを拒む', () => {
    expect(
      checkSlugChange({ slug: 'before', publishedAt: '2026-11-01T00:00:00.000Z' }, 'after'),
    ).toBe('slug-locked');
  });

  it('公開したことのある note でも、同じ識別子なら通す', () => {
    expect(
      checkSlugChange({ slug: 'before', publishedAt: '2026-11-01T00:00:00.000Z' }, 'before'),
    ).toBeNull();
  });
});

describe('checkPublishable（FR-011）', () => {
  it('説明文は 10〜40 文字か、空でなければ公開できない。前後の空白は数えない', () => {
    const errorOf = (description: string | null) =>
      checkPublishable({ title: '題', description }).description ?? null;
    expect(errorOf(null)).toBeNull();
    expect(errorOf('あ'.repeat(9))).toBe('too-short');
    expect(errorOf(` ${'あ'.repeat(9)} `)).toBe('too-short');
    expect(errorOf('あ'.repeat(10))).toBeNull();
    expect(errorOf('✌'.repeat(40))).toBeNull();
    expect(errorOf('あ'.repeat(41))).toBe('too-long');
  });

  it.each(['', '   '])('題が「%s」の版を公開しない', (title) => {
    expect(checkPublishable({ title, description: null })).toEqual({ title: 'missing' });
  });

  it('題があれば公開できる', () => {
    expect(checkPublishable({ title: '作り物の題', description: null })).toEqual({});
  });
});

describe('toNoteFormValues', () => {
  it('作成の画面は空', () => {
    expect(toNoteFormValues()).toEqual({
      slug: '',
      title: '',
      description: '',
      body: '',
      tags: '',
    });
  });

  it('編集の画面は最も新しい版と、note に付いたタグを「、」でつないだ値から始まる（FR-007）', () => {
    expect(
      toNoteFormValues({
        slug: 'sample-note',
        tags: ['設計', 'デザイン'],
        latestRevision: {
          uid: '0'.repeat(32),
          title: '新しい題',
          description: null,
          body: '新しい本文',
          createdAt: '2026-11-01T00:00:00.000Z',
        },
      }),
    ).toEqual({
      slug: 'sample-note',
      title: '新しい題',
      description: '',
      body: '新しい本文',
      tags: '設計、デザイン',
    });
  });
});

describe('isVisibleToVisitors（FR-014〜FR-016）', () => {
  it('公開で削除していない note は訪問者に見える', () => {
    expect(isVisibleToVisitors({ status: 'published', deletedAt: null })).toBe(true);
  });

  it('下書きの note は訪問者に見えない', () => {
    expect(isVisibleToVisitors({ status: 'draft', deletedAt: null })).toBe(false);
  });

  it.each(['published', 'draft'] as const)(
    '削除した note は、状態が「%s」のままでも訪問者に見えない',
    (status) => {
      expect(isVisibleToVisitors({ status, deletedAt: '2026-11-10T00:00:00.000Z' })).toBe(false);
    },
  );
});

describe('hasUnpublishedRevision（FR-012）', () => {
  const revision = (uid: string) => ({
    uid,
    title: '',
    description: null,
    body: '',
    createdAt: '2026-11-01T00:00:00.000Z',
  });
  it.each([
    ['公開した版が最も新しい', 'published', null, 'r1', 'r1', false],
    ['公開した後に保存した', 'published', null, 'r1', 'r2', true],
    ['下書き', 'draft', null, null, 'r1', false],
    ['下書きに戻した', 'draft', null, 'r1', 'r2', false],
    ['削除した', 'published', '2026-11-02T00:00:00.000Z', 'r1', 'r2', false],
  ] as const)('%s', (_label, status, deletedAt, publishedRevisionUid, latest, expected) => {
    expect(
      hasUnpublishedRevision({
        status,
        deletedAt,
        publishedRevisionUid,
        latestRevision: revision(latest),
      }),
    ).toBe(expected);
  });
});

describe('説明文が空のときの説明（FR-034）', () => {
  it('入力の 1 は本文の最初の段落を使い、0 は使わず、ほかの値は読めない', () => {
    expect(parseFirstParagraphAsDescription('1')).toBe(true);
    expect(parseFirstParagraphAsDescription('0')).toBe(false);
    expect(parseFirstParagraphAsDescription('')).toBeNull();
    expect(parseFirstParagraphAsDescription('true')).toBeNull();
  });

  it('説明文があれば、設定にかかわらず説明文を使う', () => {
    expect(summaryOf({ description: '説明文', firstParagraph: '段落' }, true)).toBe('説明文');
    expect(summaryOf({ description: '説明文', firstParagraph: '段落' }, false)).toBe('説明文');
  });

  it('説明文が空なら、本文の最初の段落を使う設定のときだけ段落を使う', () => {
    expect(summaryOf({ description: null, firstParagraph: '段落' }, true)).toBe('段落');
    expect(summaryOf({ description: null, firstParagraph: '段落' }, false)).toBeNull();
    expect(summaryOf({ description: null, firstParagraph: null }, true)).toBeNull();
  });
});
