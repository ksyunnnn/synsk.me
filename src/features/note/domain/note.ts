import type { ActionResult } from '@/shared/domain/action-result';
import { emptyToNull } from '@/shared/domain/empty-to-null';
import { parseMediaStorageKey, type MediaStorageKey } from '@/shared/domain/media';
import { isSlug } from '@/shared/domain/slug';
import type { Uid } from '@/shared/domain/uid';
import { normalizeNewlines } from '@/shared/domain/newlines';

/**
 * note の型と決まり（specs/003-note/spec.md の FR-002・FR-003・FR-005・FR-010・FR-011、
 * data-model.md の「domain の型」と「アプリケーションが守る決まり」）
 */

/** note の状態（FR-010）。`note.status` の CHECK と同じ値を、ここ 1 か所に置く */
export const NOTE_STATUSES = ['draft', 'published'] as const;
export type NoteStatus = (typeof NOTE_STATUSES)[number];

export const NOTE_STATUS_LABELS: Record<NoteStatus, string> = {
  draft: '下書き',
  published: '公開',
};

/**
 * 代表画像の出どころ（FR-024）。`note.card_image` の CHECK と同じ値。`media` はその note の画像、
 * `site` は note 用のサイト共通の画像
 */
export const NOTE_CARD_IMAGES = ['media', 'site'] as const;
export type NoteCardImage = (typeof NOTE_CARD_IMAGES)[number];

/** 主キー。URL とフォームに出さない（ADR-0051） */
export type NoteId = number;

/** 題と本文の長さの上限（FR-005、`note_revision.title`・`body` の CHECK） */
export const NOTE_TITLE_MAX_LENGTH = 200;
export const NOTE_BODY_MAX_LENGTH = 100_000;
/**
 * 説明文（リード）の文字数。題に添える一言で、題のすぐそばで一瞬だけ触れる。上限は、詳細の入口で幅 320px の画面でも
 * 2 行に収まる長さ。空にもできる。書いている途中の下書きは止めず、公開するときに確かめる（`checkPublishable`）（https://github.com/ksyunnnn/synsk.me/issues/482#issuecomment-7919168990 ）
 */
export const NOTE_DESCRIPTION_MIN_LENGTH = 10;
export const NOTE_DESCRIPTION_MAX_LENGTH = 40;

/** SQLite の `length()` と同じく、文字（コードポイント）の数で数える */
const lengthOf = (value: string) => [...value].length;

/** 版の中身 */
export type NoteRevisionContent = {
  title: string;
  /** 空なら null（FR-005） */
  description: string | null;
  body: string;
};

export type NoteRevision = NoteRevisionContent & {
  uid: Uid;
  /** 保存した日時 */
  createdAt: string;
};

/** オーナーが編集する note */
export type Note = {
  id: NoteId;
  uid: Uid;
  slug: string;
  status: NoteStatus;
  /** 初めて公開した日時。持てば一度でも公開した note（FR-003・FR-013） */
  publishedAt: string | null;
  /** 削除した日時。持てば削除した note（FR-016） */
  deletedAt: string | null;
  cardImage: NoteCardImage;
  /** 代表画像に選んだ note の画像。`cardImage` が `media` のときだけ持つ */
  cardMediaStorageKey: MediaStorageKey | null;
  /** 説明文が空のときに、本文の最初の段落を説明に使うか（FR-034）。版でなく note が持つ */
  isFirstParagraphAsDescription: boolean;
  /** 最も新しい版。編集はここから始まる（FR-007） */
  latestRevision: NoteRevision;
  /** 公開した版の uid。一度も公開していなければ null */
  publishedRevisionUid: Uid | null;
  /** その note の画像の置き場のキー。足した順 */
  mediaStorageKeys: MediaStorageKey[];
  /** 転載先の URL。記録した順（FR-031） */
  syndicationUrls: string[];
  /** タグの名前。書き手が入力した順。版でなく note が持つ（migrations/0035） */
  tags: string[];
};

/** オーナーの一覧の 1 行 */
export type NoteSummary = {
  uid: Uid;
  slug: string;
  /** 最も新しい版の題 */
  title: string;
  status: NoteStatus;
  isDeleted: boolean;
  /** 訪問者に見える note で、公開した版より新しい版があるか */
  hasUnpublishedRevision: boolean;
  createdAt: string;
};

/** 版の一覧の 1 行（FR-008） */
export type NoteRevisionSummary = {
  uid: Uid;
  title: string;
  createdAt: string;
  isLatest: boolean;
  isPublished: boolean;
};

/** 一度でも公開した note か。`published_at` を持つことで表す（data-model.md の「状態の移り変わり」） */
export const hasBeenPublished = (note: Pick<Note, 'publishedAt'>): boolean =>
  note.publishedAt !== null;

/**
 * 今、訪問者に見える note か。公開で、削除していない note だけが見える（FR-014〜FR-016）。
 * 削除しても状態は公開のまま残るため、状態だけでは決めない。オーナーの画面の言葉を選ぶための値で、
 * 訪問者に出す値の選別は Repository の実装が持つ
 */
export const isVisibleToVisitors = (note: Pick<Note, 'status' | 'deletedAt'>): boolean =>
  note.status === 'published' && note.deletedAt === null;

/** 訪問者に見える note で、公開した版より新しい版があるか。あれば、公開し直すまで訪問者に出ない（FR-012） */
export const hasUnpublishedRevision = (
  note: Pick<Note, 'status' | 'deletedAt' | 'publishedRevisionUid' | 'latestRevision'>,
): boolean => isVisibleToVisitors(note) && note.publishedRevisionUid !== note.latestRevision.uid;

/** 入力の項目の名前。フォームの値の名前と同じ */
export const NOTE_FIELDS = ['slug', 'title', 'description', 'body', 'tags'] as const;
export type NoteField = (typeof NOTE_FIELDS)[number];

/** 編集の画面のフォームが、入力の項目とは別に送る値 */
export const NOTE_UID_FIELD = 'noteUid';
/** 開いたときの最も新しい版の uid（research.md の R4） */
export const OPENED_REVISION_UID_FIELD = 'openedRevisionUid';
/** 戻す版の uid（FR-009） */
export const REVISION_UID_FIELD = 'revisionUid';

export type NoteFieldError =
  | 'missing'
  | 'invalid'
  | 'too-long'
  | 'too-short'
  | 'slug-taken'
  /** 一度でも公開した note の識別子を変えようとした（FR-003） */
  | 'slug-locked';

export type NoteFormValues = Record<NoteField, string>;
export type NoteFieldErrors = Partial<Record<NoteField, NoteFieldError>>;
export type NoteFormResult = ActionResult<NoteField, NoteFieldError>;

/** 転載先を外すフォームの結果 */
export type RemoveSyndicationResult = { status: 'saved' } | { status: 'forbidden' };

/** 過去の版に戻すフォームの結果。戻せたときは Server Action が編集の画面へ移す */
export type RevertNoteResult = { status: 'forbidden' } | { status: 'conflict' };

/**
 * 代表画像の入力の名前（FR-024・FR-025）。値は `site`、その note の画像なら
 * `media:<storageKey>`
 */
export const CARD_IMAGE_FIELD = 'cardImage';

/** 画像を足すときに、足した画像を代表画像にもすることを示す値の名前（FR-025） */
export const AS_CARD_IMAGE_FIELD = 'asCardImage';

const CARD_MEDIA_PREFIX = 'media:';

/** 代表画像の入力の値 */
export const toCardImageValue = (cardImage: VisitorNoteCardImage): string =>
  cardImage.kind === 'media' ? `${CARD_MEDIA_PREFIX}${cardImage.storageKey}` : cardImage.kind;

/** 代表画像の入力を読む。読めなければ null */
export const parseCardImageChoice = (value: string): VisitorNoteCardImage | null => {
  if (value.startsWith(CARD_MEDIA_PREFIX)) {
    const storageKey = parseMediaStorageKey(value.slice(CARD_MEDIA_PREFIX.length));
    return storageKey === null ? null : { kind: 'media', storageKey };
  }
  return value === 'site' ? { kind: 'site' } : null;
};

/** 代表画像の誤り。`media-not-owned` は、その note の画像でない（FR-025） */
export type CardImageFormResult = ActionResult<
  typeof CARD_IMAGE_FIELD,
  'invalid' | 'media-not-owned'
>;

/**
 * 説明文が空のときに本文の最初の段落を説明に使うかの入力の名前（FR-034）。値は `1`（使う）か
 * `0`（何も出さない）。1 つのラジオボタンの並びで送る
 */
export const FIRST_PARAGRAPH_AS_DESCRIPTION_FIELD = 'isFirstParagraphAsDescription';

/** 本文の最初の段落を説明に使うかの入力を読む。`1` と `0` のほかは読めず null */
export const parseFirstParagraphAsDescription = (value: string): boolean | null =>
  value === '1' ? true : value === '0' ? false : null;

export type FirstParagraphAsDescriptionFormResult = ActionResult<
  typeof FIRST_PARAGRAPH_AS_DESCRIPTION_FIELD,
  'invalid'
>;

/**
 * `<meta name="description">` と OGP の説明（FR-034、research.md の R11・R19）。説明文があれば
 * 説明文。空なら、本文の最初の段落を使う note だけが段落を使い、使わない note は null
 */
export const summaryOf = (
  content: { description: string | null; firstParagraph: string | null },
  isFirstParagraphAsDescription: boolean,
): string | null =>
  content.description ?? (isFirstParagraphAsDescription ? content.firstParagraph : null);

/** 画像のファイルの入力の名前（FR-023）。1 回の操作で 1 枚（research.md の R12） */
export { MEDIA_FILE_FIELD } from '@/shared/domain/media';

export type { MediaFormResult } from '@/shared/domain/media';

/** 本文に貼る画像の印（research.md の R11）。決まりは共有の Markdown の決まりが持つ */
export { mediaMarkOf } from '@/shared/domain/markdown';

/** 転載先の URL の入力の名前（FR-031）。外すフォームも同じ名前で URL を送る（research.md の R14） */
export const SYNDICATION_URL_FIELD = 'syndicationUrl';

/** 転載先の URL の誤り。`taken` は同じ URL がどれかの note に記録済み（FR-032） */
export type SyndicationFieldError = 'missing' | 'invalid' | 'taken';

export type SyndicationFormResult = ActionResult<
  typeof SYNDICATION_URL_FIELD,
  SyndicationFieldError
>;

/** 取り直す URL カードの入力の名前（User Story 6 の 3、FR-029）。URL だけの段落の URL を送る */
export const LINK_PREVIEW_URL_FIELD = 'linkPreviewUrl';

/**
 * 参照先の情報を取れなかった理由。値は src/features/note/server/link-preview-fetch.ts の
 * `LinkPreviewFailure` と同じ。画面に理由を出すため、domain の言葉として持つ
 */
export type LinkPreviewFetchFailure =
  'blocked' | 'http' | 'network' | 'timeout' | 'too-many-redirects';

/** 取り直せなかった理由。`not-in-body` は、最も新しい版の本文に URL だけの段落として無い URL */
export type LinkPreviewRefetchError = 'not-in-body' | LinkPreviewFetchFailure;

export type LinkPreviewRefetchFormResult = ActionResult<
  typeof LINK_PREVIEW_URL_FIELD,
  LinkPreviewRefetchError
>;

/** 保存する内容。タグは版に入れず、note に付け直す */
export type NoteInput = NoteRevisionContent & { slug: string; tags: string[] };

/** タグの入力の区切り。読点・半角のカンマ・全角のカンマ */
const TAG_SEPARATOR = /[、,，]/;

/** 編集の欄にタグを出すときのつなぎ */
const TAG_JOINER = '、';

/**
 * タグの入力を、タグの名前の並びに読み替える。区切りで分け、前後の空白を除き、空を捨てる。
 * 同じ名前は最初の 1 つだけを残し、入力した順を保つ
 */
export const parseTags = (value: string): string[] => [
  ...new Set(
    value
      .split(TAG_SEPARATOR)
      .map((name) => name.trim())
      .filter((name) => name !== ''),
  ),
];

/**
 * フォームの値を保存する内容に読み替える。題は前後の空白を除き、空でもよい（下書きは題が空でも
 * 保存できる。公開は `checkPublishable` が止める）。説明文が空なら null（FR-005）
 */
export const parseNoteInput = (
  values: NoteFormValues,
): { ok: true; input: NoteInput } | { ok: false; errors: NoteFieldErrors } => {
  const errors: NoteFieldErrors = {};

  if (values.slug === '') errors.slug = 'missing';
  else if (!isSlug(values.slug)) errors.slug = 'invalid';

  const title = values.title.trim();
  if (lengthOf(title) > NOTE_TITLE_MAX_LENGTH) errors.title = 'too-long';

  const description = emptyToNull(normalizeNewlines(values.description).trim());

  const body = normalizeNewlines(values.body);
  if (lengthOf(body) > NOTE_BODY_MAX_LENGTH) errors.body = 'too-long';

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    input: {
      slug: values.slug,
      title,
      description,
      body,
      tags: parseTags(values.tags),
    },
  };
};

/**
 * 識別子の書き換えを確かめる（FR-003）。一度でも公開した note は、今の識別子と違う識別子を拒む。
 * トリガ `note_slug_fixed_after_publication` を最後の守りに残す
 */
export const checkSlugChange = (
  note: Pick<Note, 'slug' | 'publishedAt'>,
  requestedSlug: string,
): NoteFieldError | null =>
  hasBeenPublished(note) && requestedSlug !== note.slug ? 'slug-locked' : null;

/**
 * 版を公開できるか（FR-011）。題が空か空白だけの版は公開しない。トリガ
 * `note_published_revision_valid` を最後の守りに残す
 */
export const checkPublishable = (
  revision: Pick<NoteRevisionContent, 'title' | 'description'>,
): NoteFieldErrors => {
  if (revision.title.trim() === '') return { title: 'missing' };
  if (revision.description === null) return {};
  const length = lengthOf(revision.description.trim());
  if (length < NOTE_DESCRIPTION_MIN_LENGTH) return { description: 'too-short' };
  if (length > NOTE_DESCRIPTION_MAX_LENGTH) return { description: 'too-long' };
  return {};
};

/**
 * フォームの初めの値。作成の画面は空、編集の画面は最も新しい版（FR-007）と、note に付いたタグを
 * `、` でつないだ値
 */
export const toNoteFormValues = (
  note?: Pick<Note, 'slug' | 'latestRevision' | 'tags'>,
): NoteFormValues =>
  note
    ? {
        slug: note.slug,
        title: note.latestRevision.title,
        description: note.latestRevision.description ?? '',
        body: note.latestRevision.body,
        tags: note.tags.join(TAG_JOINER),
      }
    : { slug: '', title: '', description: '', body: '', tags: '' };

/*
 * 訪問者向けの DTO（contracts/visitor-note.md）。Repository の実装が、公開で削除していない
 * note の公開した版だけを読んで詰める。画面・`<title>`・OGP はこの値だけを使う
 */

/** 代表画像。`site` の note のカードに出す画像は plan.md の U8 */
export type VisitorNoteCardImage =
  { kind: 'site' } | { kind: 'media'; storageKey: MediaStorageKey };

/**
 * URL だけの段落が指す参照先の情報（FR-029・FR-030）。題があればカードで、無ければリンクで出す
 * （research.md の R13、`src/features/note/components/link-card.tsx`）
 */
export type VisitorLinkPreview = {
  url: string;
  title: string | null;
  imageUrl: string | null;
};

export type VisitorNote = {
  slug: string;
  title: string;
  /** 公開した版の説明文。空なら null */
  description: string | null;
  /**
   * `<meta name="description">` と OGP の説明。説明文が空なら、本文の最初の段落を使う note は
   * その段落の文字列で、使わない note と、どちらも無い note は null（`summaryOf`、FR-034、
   * research.md の R11）。最初の段落に書いた生の HTML の文字は除かずに文字のまま
   * 残す（2026-11-09、PM。本文の表示と揃える）
   */
  summary: string | null;
  body: string;
  /** 初めて公開した日時（FR-013） */
  publishedAt: string;
  cardImage: VisitorNoteCardImage;
  /**
   * 公開した版の本文が指す画像のうち、その note の画像の置き場のキー。現れた順。画像の `src` は
   * この並びにある値だけから作る（research.md の R11・R12）
   */
  media: MediaStorageKey[];
  /** 公開した版の URL だけの段落が指す参照先の情報。取ったことのある URL だけ */
  linkPreviews: VisitorLinkPreview[];
  /** 記録した転載先の URL。記録した順（FR-038） */
  syndicationUrls: string[];
  /** 付けたタグの名前。付けた順（#484）。版には属さないため、公開した版でも最も新しい版でも同じ */
  tags: string[];
  /**
   * 編集した日（FR-039）。描く版を保存した日時で、初めて公開した日時より後のときだけ持つ。
   * そうでなければ null
   */
  editedAt: string | null;
};

/** 前後の記事の 1 つ（FR-040）。題は公開した版のもの */
type AdjacentNote = { slug: string; title: string };

/** 前後の記事（FR-040）。前はより前に作った note、後はより後に作った note。無ければ null */
export type AdjacentNotes = { previous: AdjacentNote | null; next: AdjacentNote | null };

/**
 * RSS の 1 件（FR-043）。題と説明は公開した版のもの。説明は訪問者に見せる note の説明（`summary`、
 * FR-034）と同じ値で、無ければ null
 */
export type FeedNote = { slug: string; title: string; summary: string | null; publishedAt: string };

/** 編集した日（FR-039）。版を保存した日時が初めて公開した日時より後のときだけ返す */
export const editedAtOf = (revisionCreatedAt: string, publishedAt: string | null): string | null =>
  publishedAt !== null && revisionCreatedAt > publishedAt ? revisionCreatedAt : null;

/**
 * 見た目の確認（`/dash/notes/{uid}/preview`、research.md の R15）で描く形。訪問者向けと同じ形を、
 * 最も新しい版から詰める。一度も公開していない note は初めて公開した日時を持たない
 */
export type NotePreview = Omit<VisitorNote, 'publishedAt'> & { publishedAt: string | null };
