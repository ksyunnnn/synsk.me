import type { MediaDimensions } from '@/shared/domain/media-dimensions';
import type { ActionResult } from '@/shared/domain/action-result';
import type { Author } from '@/shared/domain/author';
import {
  parseMediaStorageKey,
  type MediaAccess,
  type MediaStorageKey,
} from '@/shared/domain/media';
import { emptyToNull } from '@/shared/domain/empty-to-null';
import { parseOrganizationName, type Organization } from '@/shared/domain/organization';
import { toPeriod, type Period, toPeriodFieldError } from '@/shared/domain/period';
import { SITE_STATUSES, parseSiteStatus, type SiteStatus } from '@/shared/domain/site-status';
import { isSlug, newSlug } from '@/shared/domain/slug';
import { parseUid, type Uid } from '@/shared/domain/uid';
import { isWebUrl } from '@/shared/domain/web-url';
import { PROJECT_KINDS, isProjectKind, type ProjectKind } from '@/shared/domain/project-kind';
import {
  isProjectResponsibility,
  sortProjectResponsibilities,
  type ProjectResponsibility,
} from '@/shared/domain/project-responsibility';
import { normalizeNewlines } from '@/shared/domain/newlines';
import { readMarkdown } from '@/shared/domain/markdown';

/**
 * 実績の型と決まり（specs/001-career-and-project/spec.md の FR-011〜FR-019・FR-026・FR-044、
 * data-model.md の「アプリケーションが守る決まり」）。
 */

export type ProjectId = number;

/** 文字列の id を読む。正の整数でなければ null。使い手はスキルの id の読み取り */
export const parseProjectId = (value: string): ProjectId | null =>
  /^[1-9]\d{0,15}$/.test(value) ? Number(value) : null;

/**
 * 本文の傍らに並べる画像 1 枚（issue #519）。その実績の画像からオーナーが選ぶ。並びの順が、出す順になる
 */
export type ProjectImage = {
  storageKey: MediaStorageKey;
  /** 代替テキスト。空にできない */
  alt: string;
  caption: string | null;
};

/** オーナーが編集する実績 */
export type Project = {
  id: ProjectId;
  /** 管理画面の URL とフォームで実績を指す識別子。訪問者向けの URL は slug */
  uid: Uid;
  slug: string;
  organization: Pick<Organization, 'id' | 'name' | 'nameMasked'>;
  /** オーナーがその実績でした行為。1 つ以上で、入力した順（issue #429） */
  kinds: ProjectKind[];
  /** 担当。決めた順。種類に開発を持たない実績は空（FR-047） */
  responsibilities: ProjectResponsibility[];
  title: string;
  titleMasked: string;
  isMasked: boolean;
  /** サイトに載せるか（FR-044） */
  status: SiteStatus;
  period: Period;
  description: string | null;
  url: string | null;
  /** その実績のコードを置いたリポジトリの URL。ホストを問わない（FR-018） */
  repositoryUrl: string | null;
  /** つないだスキルの id（FR-032） */
  skillIds: number[];
  /** この実績の画像の置き場のキー。足した順（FR-027） */
  mediaStorageKeys: MediaStorageKey[];
  /** 代表画像の置き場のキー。無ければ null（FR-028） */
  cardMediaKey: MediaStorageKey | null;
  /** 本文の傍らに並べる画像。オーナーが決めた順 */
  images: ProjectImage[];
  /** 更新日時。編集の画面を開いたときの値を、楽観ロックに使う（research.md の R7） */
  updatedAt: string;
};

/** オーナーの一覧の 1 行 */
export type ProjectSummary = Pick<
  Project,
  | 'id'
  | 'uid'
  | 'slug'
  | 'kinds'
  | 'title'
  | 'isMasked'
  | 'status'
  | 'period'
  | 'description'
  | 'mediaStorageKeys'
  | 'cardMediaKey'
  | 'skillIds'
> & {
  organizationId: number;
  organizationName: string;
};

/** オーナーの一覧を絞る条件。null の条件では絞らない（issue #330） */
export type ProjectListFilter = {
  kind: ProjectKind | null;
  organizationUid: Uid | null;
  /** サイトに載せるか */
  status: SiteStatus | null;
  /** 秘匿化するか */
  isMasked: boolean | null;
};

/** 絞らない条件。すべての実績を読む */
export const NO_PROJECT_FILTER: ProjectListFilter = {
  kind: null,
  organizationUid: null,
  status: null,
  isMasked: null,
};

/** オーナーの一覧を組織で絞るときの選択肢。実績を持つ組織だけ（issue #330） */
export type ProjectOrganizationOption = { uid: Uid; name: string };

/** オーナーの一覧のカードに出す、本文の要約と画像（issue #330） */
export type ProjectCardPreview = {
  /** 本文の最初の段落。無ければ null */
  excerpt: string | null;
  /**
   * 出す画像の置き場のキー。代表画像があればそれ、無ければ本文が最初に指すその実績の画像。
   * 代表画像の無いときに本文の画像を出すのは、決定の無い仮説（issue #330 の宣言）
   */
  imageKey: MediaStorageKey | null;
};

export const toProjectCardPreview = (
  project: Pick<ProjectSummary, 'description' | 'mediaStorageKeys' | 'cardMediaKey'>,
): ProjectCardPreview => {
  if (project.description === null) return { excerpt: null, imageKey: project.cardMediaKey };
  const { firstParagraph, mediaKeys } = readMarkdown(project.description);
  const bodyImage = mediaKeys.find((key) => project.mediaStorageKeys.includes(key)) ?? null;
  return { excerpt: firstParagraph, imageKey: project.cardMediaKey ?? bodyImage };
};

/**
 * 保存する内容。組織は組織名で指し、無ければ作る（FR-002・FR-003）。
 * `organizationNameMasked` は、組織を作るときと、組織が秘匿化した組織名を持たないときに入れる
 */
export type ProjectContent = {
  organizationName: string;
  organizationNameMasked: string | null;
  /** 1 つ以上で、重ならない。入力した順（issue #429） */
  kinds: ProjectKind[];
  /** 担当。決めた順で、重ならない。種類に開発を持たない実績は空（FR-047） */
  responsibilities: ProjectResponsibility[];
  title: string;
  titleMasked: string;
  isMasked: boolean;
  status: SiteStatus;
  period: Period;
  description: string | null;
  url: string | null;
  repositoryUrl: string | null;
  /** つなぐスキルの id。0 個以上（FR-032） */
  skillIds: number[];
  /** 本文の傍らに並べる画像。同じ画像を 2 度並べない。登録では画像をまだ持たないので空 */
  images: ProjectImage[];
};

/** 入力の項目の名前。フォームの値の名前と同じ */
export const PROJECT_FIELDS = [
  'organizationName',
  'organizationNameMasked',
  /** 行為をカンマで区切った値。入力した順 */
  'kinds',
  /** 担当をカンマで区切った値 */
  'responsibilities',
  'title',
  'titleMasked',
  'isMasked',
  'status',
  'startedOn',
  'endedOn',
  'description',
  'url',
  'repositoryUrl',
  'slug',
  /** つなぐスキルの id をカンマで区切った値。フォームはチェックボックスの並びで送る */
  'skillIds',
  /** 並べる画像の JSON（`serializeProjectImages`）。登録のフォームは送らない */
  'images',
] as const;
export type ProjectField = (typeof PROJECT_FIELDS)[number];

/** 編集の画面のフォームが、入力の項目とは別に送る値 */
export const PROJECT_UID_FIELD = 'projectUid';

/**
 * 代表画像を選ぶ入力の名前（FR-028）。値はその実績の画像の置き場のキーか、代表画像を外す `none`
 */
export const CARD_IMAGE_FIELD = 'cardImage';
export const NO_CARD_IMAGE = 'none';

/** 画像を足すフォームが、足した画像を代表画像にもするときに送る値（FR-028 の「本文とは別に登録」） */
export const AS_CARD_IMAGE_FIELD = 'asCardImage';

/** 代表画像を選ぶ Server Action の結果。`media-not-owned` はその実績の画像でないキー */
export type CardImageFormResult = ActionResult<
  typeof CARD_IMAGE_FIELD,
  'invalid' | 'media-not-owned'
>;

/** 消す画像を指す入力の名前。値はその実績の画像の置き場のキー */
export const DELETE_MEDIA_FIELD = 'mediaStorageKey';

/** 画像を消す Server Action の結果。`media-not-owned` はその実績の画像でないキー */
export type DeleteMediaFormResult = ActionResult<
  typeof DELETE_MEDIA_FIELD,
  'invalid' | 'media-not-owned'
>;
export const OPENED_UPDATED_AT_FIELD = 'openedUpdatedAt';

export type ProjectFieldError =
  | 'missing'
  | 'invalid'
  | 'ended-before-started'
  | 'slug-taken'
  | 'masked-slug-locked'
  | 'masked-name-required'
  /** 並べる画像のどれかに代替テキストが無い */
  | 'alt-missing'
  /** 並べる画像のどれかが、その実績の画像でない */
  | 'media-not-owned';

export type ProjectFormValues = Record<ProjectField, string>;

export type ProjectFormResult = ActionResult<ProjectField, ProjectFieldError>;

/** `isMasked` の値。送られた値が秘匿化しないことを示すときだけ、秘匿化しない（FR-015） */
const IS_MASKED_VALUES = { masked: '1', unmasked: '0' } as const;

/** 並べる画像を、フォームの 1 つの値にする。キャプションが無ければ空の文字列 */
export const serializeProjectImages = (images: ProjectImage[]): string =>
  JSON.stringify(
    images.map(({ storageKey, alt, caption }) => ({ storageKey, alt, caption: caption ?? '' })),
  );

const toProjectImage = (value: unknown): ProjectImage | null => {
  if (typeof value !== 'object' || value === null) return null;
  const { storageKey, alt, caption } = value as Record<string, unknown>;
  if (typeof storageKey !== 'string' || typeof alt !== 'string' || typeof caption !== 'string')
    return null;
  if (parseMediaStorageKey(storageKey) === null) return null;
  return { storageKey, alt: alt.trim(), caption: emptyToNull(caption)?.trim() ?? null };
};

/**
 * `serializeProjectImages` の値を読む。空の文字列は 0 枚。形が違うか、同じ画像を 2 度持てば null。
 * 代替テキストが空かどうかは確かめない
 */
export const readProjectImages = (value: string): ProjectImage[] | null => {
  if (value === '') return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return null;
  }
  if (!Array.isArray(parsed)) return null;
  const images = parsed.map(toProjectImage).filter((image) => image !== null);
  if (images.length !== parsed.length) return null;
  return new Set(images.map((image) => image.storageKey)).size === images.length ? images : null;
};

/**
 * `serializeProjectImages` の値から、その実績にもう無い画像を除く。除く画像が無いか、読めない値なら
 * そのまま返す（登録のフォームの空の文字列を変えない）
 */
export const dropDeletedImages = (value: string, mediaStorageKeys: string[]): string => {
  const images = readProjectImages(value);
  const kept = images?.filter(({ storageKey }) => mediaStorageKeys.includes(storageKey));
  return !kept || kept.length === images?.length ? value : serializeProjectImages(kept);
};

/**
 * フォームの値を保存する内容に読み替える。秘匿化するかは、秘匿化しないと選んだときだけ
 * false にし、値が無いか読めなければ秘匿化する（FR-015）。サイトに載せるかは、載せると選んだ
 * ときだけ載せる（FR-044）。識別子はここで読まない
 */
export const parseProjectContent = (
  values: ProjectFormValues,
):
  | { ok: true; content: ProjectContent }
  | { ok: false; errors: Partial<Record<ProjectField, ProjectFieldError>> } => {
  const errors: Partial<Record<ProjectField, ProjectFieldError>> = {};

  const organizationName = parseOrganizationName(values.organizationName);
  if (organizationName === null) errors.organizationName = 'missing';
  const kinds = values.kinds.split(',').filter((kind) => kind !== '');
  if (kinds.length === 0) errors.kinds = 'missing';
  else if (!kinds.every(isProjectKind) || new Set(kinds).size !== kinds.length) {
    errors.kinds = 'invalid';
  }
  const responsibilities = values.responsibilities.split(',').filter((value) => value !== '');
  if (!responsibilities.every(isProjectResponsibility)) errors.responsibilities = 'invalid';
  if (values.title.trim() === '') errors.title = 'missing';
  if (values.titleMasked.trim() === '') errors.titleMasked = 'missing';

  const period = toPeriod(values.startedOn, values.endedOn);
  if (!period.ok) {
    const [field, reason] = toPeriodFieldError(period.error, values.startedOn);
    errors[field] = reason;
  }

  const url = emptyToNull(values.url);
  if (url !== null && !isWebUrl(url.trim())) errors.url = 'invalid';
  const repositoryUrl = emptyToNull(values.repositoryUrl);
  if (repositoryUrl !== null && !isWebUrl(repositoryUrl.trim())) errors.repositoryUrl = 'invalid';

  const skillIdTexts = values.skillIds.split(',').filter((id) => id !== '');
  const skillIds = skillIdTexts.map(parseProjectId);
  if (skillIds.some((id) => id === null)) errors.skillIds = 'invalid';

  const images = readProjectImages(values.images);
  if (images === null) errors.images = 'invalid';
  else if (images.some((image) => image.alt === '')) errors.images = 'alt-missing';

  if (
    Object.keys(errors).length > 0 ||
    organizationName === null ||
    !period.ok ||
    images === null
  ) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    content: {
      organizationName,
      organizationNameMasked: emptyToNull(values.organizationNameMasked)?.trim() ?? null,
      kinds: kinds as ProjectKind[],
      // 担当は開発の仕事の内訳なので、種類に開発が無ければ空にする（FR-047）
      responsibilities: kinds.includes('develop')
        ? sortProjectResponsibilities(responsibilities as ProjectResponsibility[])
        : [],
      title: values.title.trim(),
      titleMasked: values.titleMasked.trim(),
      isMasked: values.isMasked !== IS_MASKED_VALUES.unmasked,
      status: parseSiteStatus(values.status),
      period: period.period,
      description: emptyToNull(normalizeNewlines(values.description)),
      url: url?.trim() ?? null,
      repositoryUrl: repositoryUrl?.trim() ?? null,
      skillIds: [...new Set(skillIds as number[])],
      images,
    },
  };
};

/**
 * 編集で保存する識別子を決める（FR-013）。
 * - 秘匿化しない実績を秘匿化に切り替えたら、新しい uid（research.md の R6）
 * - 秘匿化した実績は、送られた識別子が今の識別子と違えば拒む。秘匿化を外すときも、
 *   その保存では識別子を変えない（data-model.md の「状態の切り替え」）
 * - 秘匿化しない実績は、送られた識別子の形を確かめて使う
 */
export const decideProjectSlug = (
  current: Pick<Project, 'slug' | 'isMasked'>,
  next: { isMasked: boolean; requestedSlug: string },
): { ok: true; slug: string } | { ok: false; error: ProjectFieldError } => {
  if (current.isMasked) {
    return next.requestedSlug === current.slug
      ? { ok: true, slug: current.slug }
      : { ok: false, error: 'masked-slug-locked' };
  }
  if (next.isMasked) return { ok: true, slug: newSlug() };
  if (next.requestedSlug === '') return { ok: false, error: 'missing' };
  return isSlug(next.requestedSlug)
    ? { ok: true, slug: next.requestedSlug }
    : { ok: false, error: 'invalid' };
};

/** フォームの初めの値。登録の画面は空で、秘匿化し、サイトに載せない（FR-015・FR-044） */
export const toProjectFormValues = (project?: Project): ProjectFormValues =>
  project
    ? {
        organizationName: project.organization.name,
        organizationNameMasked: project.organization.nameMasked ?? '',
        kinds: project.kinds.join(','),
        responsibilities: project.responsibilities.join(','),
        title: project.title,
        titleMasked: project.titleMasked,
        isMasked: project.isMasked ? IS_MASKED_VALUES.masked : IS_MASKED_VALUES.unmasked,
        status: project.status,
        startedOn: project.period.startedOn,
        endedOn: project.period.endedOn ?? '',
        description: project.description ?? '',
        url: project.url ?? '',
        repositoryUrl: project.repositoryUrl ?? '',
        slug: project.slug,
        skillIds: project.skillIds.join(','),
        images: serializeProjectImages(project.images),
      }
    : {
        organizationName: '',
        organizationNameMasked: '',
        kinds: PROJECT_KINDS[0],
        responsibilities: '',
        title: '',
        titleMasked: '',
        isMasked: IS_MASKED_VALUES.masked,
        status: 'draft',
        startedOn: '',
        endedOn: '',
        description: '',
        url: '',
        repositoryUrl: '',
        slug: '',
        skillIds: '',
        images: '',
      };

/*
 * 訪問者向けの DTO（contracts/visitor-project.md）。Repository の実装が `is_masked` を見て、
 * 出してよい列だけを読んで詰める。画面・`<title>`・OGP はこの値だけを使う
 */

/** 秘匿化しない実績 */
export type UnmaskedVisitorProject = {
  isMasked: false;
  slug: string;
  /** 種類。オーナーが入力した順（FR-048） */
  kinds: ProjectKind[];
  /** 担当。決めた順（FR-047） */
  responsibilities: ProjectResponsibility[];
  title: string;
  organizationName: string;
  period: Period;
  skills: string[];
  /** 本文の Markdown（FR-023、plan.md の U4） */
  body: string | null;
  url: string | null;
  repositoryUrl: string | null;
  /**
   * 訪問者に出してよい画像の置き場のキー。本文が指す、この実績の画像だけ（FR-030）。本文の画像は
   * このキーだけを `/projects/{slug}/media/{key}` で出す
   */
  media: MediaStorageKey[];
  /** 代表画像の置き場のキー。無ければ null（FR-028・FR-030） */
  cardImageKey: MediaStorageKey | null;
  /** 本文の傍らに並べる画像。オーナーが決めた順。無ければ空（issue #519） */
  images: ProjectImage[];
  /** 上の 3 つの画像の、表示の縦横の大きさ。分からない画像は持たない */
  dimensions: Record<MediaStorageKey, MediaDimensions>;
};

/** 秘匿化した実績。本文・関連 URL・リポジトリの URL・画像を持たない（FR-021・FR-022・FR-026・FR-030） */
export type MaskedVisitorProject = {
  isMasked: true;
  slug: string;
  /** 種類。オーナーが入力した順（FR-048） */
  kinds: ProjectKind[];
  /** 担当。決めた順（FR-047） */
  responsibilities: ProjectResponsibility[];
  title: string;
  /** 秘匿化した組織名。持たない組織を指す秘匿化した実績は、訪問者に出さない（plan.md の U2） */
  organizationName: string;
  period: Period;
  skills: string[];
};

export type VisitorProject = UnmaskedVisitorProject | MaskedVisitorProject;

/** 前後の実績の 1 件。秘匿化した実績の題は秘匿化した題 */
type AdjacentProject = { slug: string; title: string };

/** 前後の実績（FR-049）。前はより前に始まった実績、後はより後に始まった実績。無ければ null */
export type AdjacentProjects = {
  previous: AdjacentProject | null;
  next: AdjacentProject | null;
};

/**
 * 実績の画像を訪問者に見せてよいか（FR-030）。サイトに載せる、秘匿化しない実績の、本文が指す
 * その実績の画像・代表画像・並べる画像だけを `public` にする。秘匿化した実績・サイトに載せない実績の画像は
 * `hidden`
 */
export const visitorProjectMediaAccess = (
  project: VisitorProject | null,
  storageKey: MediaStorageKey,
): MediaAccess => {
  if (!project || project.isMasked) return 'hidden';
  return project.media.includes(storageKey) ||
    project.cardImageKey === storageKey ||
    project.images.some((image) => image.storageKey === storageKey)
    ? 'public'
    : 'hidden';
};

/**
 * 実績の画像をオーナーに見せてよいか（issue #330）。管理画面の一覧が、サイトに載せない実績と
 * 秘匿化した実績の画像も描くために使う。オーナーで、その実績の画像なら `restricted`（どの
 * キャッシュにも残さない。docs/REQUIREMENTS.md の NFR-09）。ほかは `hidden`
 */
export const ownerProjectMediaAccess = (
  author: Author | null,
  project: Pick<Project, 'mediaStorageKeys'> | null,
  storageKey: MediaStorageKey,
): MediaAccess =>
  author !== null && project !== null && project.mediaStorageKeys.includes(storageKey)
    ? 'restricted'
    : 'hidden';

/** 一覧の URL の検索の値（`?kind=` など）。Next.js の `searchParams` の 1 つの値の形 */
type ListParam = string | string[] | undefined;

/** `?kind=` の値。種類の値でなければ、すべての種類 */
const parseKind = (value: ListParam): ProjectKind | null =>
  typeof value === 'string' && isProjectKind(value) ? value : null;

/** `?org=` の値。uid の形でなければ、すべての組織 */
const parseOrganizationUid = (value: ListParam): Uid | null =>
  typeof value === 'string' ? parseUid(value) : null;

/** `?status=` の値。サイトに載せるかの値でなければ、どちらも */
const parseStatus = (value: ListParam): SiteStatus | null =>
  SITE_STATUSES.find((status) => status === value) ?? null;

/** `?masked=` の値。`true` か `false` でなければ、どちらも */
const parseIsMasked = (value: ListParam): boolean | null =>
  value === 'true' ? true : value === 'false' ? false : null;

/** オーナーの一覧の URL の検索の値を、絞り込みの条件にする。読めない値は、その条件で絞らない */
export const parseProjectListFilter = (params: {
  kind?: ListParam;
  org?: ListParam;
  status?: ListParam;
  masked?: ListParam;
}): ProjectListFilter => ({
  kind: parseKind(params.kind),
  organizationUid: parseOrganizationUid(params.org),
  status: parseStatus(params.status),
  isMasked: parseIsMasked(params.masked),
});
