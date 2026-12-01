import type { ActionResult } from '@/shared/domain/action-result';
import type { Period } from '@/shared/domain/period';
import { parseUid, type Uid } from '@/shared/domain/uid';

/**
 * スキルの型と決まり（specs/001-career-and-project/spec.md の FR-031〜FR-034）。
 * 大文字と小文字だけ違う名前の重複は、`skill.name` の `COLLATE NOCASE` の UNIQUE が止める。
 * 親子が 1 段で自分を親にしないこと、役割の値、子を持つ行が役割を持たないことは、`skill.parent_id`・
 * `skill.role` の CHECK とトリガが止める（migrations/0029）
 */

/**
 * スキルの役割と表示名（FR-031）。`skill.role` の CHECK と同じ値を、ここ 1 か所に置く。値を英字の
 * 識別子で持つのは `project.kind` と同じ（ADR-0055）
 */
export const SKILL_ROLES = [
  'language',
  'framework',
  'ui',
  'state_management',
  'data',
  'auth',
  'hosting',
  'testing',
  'ci_quality',
  'design',
  'dev_tool',
  'domain_specific',
  'other',
] as const;
export type SkillRole = (typeof SKILL_ROLES)[number];

export const SKILL_ROLE_LABELS: Record<SkillRole, string> = {
  language: '言語',
  framework: 'フレームワーク',
  ui: 'UI',
  state_management: '状態管理',
  data: 'データ',
  auth: '認証',
  hosting: 'ホスティング',
  testing: 'テスト',
  ci_quality: 'CI・品質',
  design: 'デザイン',
  dev_tool: '開発の道具',
  /** 特定の領域の依頼で効くもの（marked、MapLibre GL など） */
  domain_specific: '領域特化',
  /** どこにも入らないもの（axios など） */
  other: 'その他',
};

export type SkillId = number;

export type Skill = {
  id: SkillId;
  /** 管理画面の URL とフォームでスキルを指す識別子 */
  uid: Uid;
  name: string;
  /** 経験年数を手で上書きした月数。null なら実績の期間から求める（FR-034） */
  monthsOverride: number | null;
  /** 親のスキル（Cloudflare に対する D1 など）の id。null なら親を持たない（FR-031） */
  parentId: SkillId | null;
  /** 役割。親のスキルは持たない。null なら役割を付けていない（FR-031） */
  role: SkillRole | null;
};

/**
 * スキルの一覧の 1 行。そのスキルをつないだ実績の期間を持ち、経験年数をユースケースが求める。
 * 子をつないだ実績の期間は含めない。親の経験年数に使う期間は `experiencePeriodsBySkill` が求める
 */
export type SkillWithPeriods = Skill & { periods: Period[] };

/**
 * 経験年数を求める期間（FR-033）。スキルの id ごとに返す。親は、親か子のどれかをつないだ
 * 実績の期間。子と親を持たないスキルは、そのスキルをつないだ実績の期間。同じ実績が親と子の
 * 両方をつないでいても、重なる月は `countExperienceMonths` が 1 回だけ数える
 */
export const experiencePeriodsBySkill = (
  skills: readonly SkillWithPeriods[],
): Map<SkillId, Period[]> => {
  const bySkill = new Map(skills.map((skill) => [skill.id, [...skill.periods]]));
  for (const skill of skills) {
    if (skill.parentId !== null) bySkill.get(skill.parentId)?.push(...skill.periods);
  }
  return bySkill;
};

/** 一覧に出す、経験年数を求めたスキル */
export type SkillSummary = Skill & {
  /** 実績の期間から求めた月数（FR-033）。保存しない */
  computedMonths: number;
  /** 使う月数。上書きがあればそれ、無ければ求めた月数（FR-034） */
  experienceMonths: number;
};

export const SKILL_FIELDS = [
  'name',
  'overrideYears',
  'overrideMonths',
  'role',
  'parentId',
  'unlinkedProjects',
] as const;
export type SkillField = (typeof SKILL_FIELDS)[number];
/**
 * `parent-invalid` は、親にできないスキル（親か役割を持つ、自分、無い）を選んだこと。
 * `has-children` は、子を持つスキルに役割を付けたこと（FR-031）
 */
export type SkillFieldError =
  'missing' | 'invalid' | 'name-taken' | 'parent-invalid' | 'has-children';
export type SkillFormValues = Record<SkillField, string>;
export type SkillFormResult = ActionResult<SkillField, SkillFieldError>;

/** 保存する内容。id と uid は DB が決める */
export type SkillContent = Omit<Skill, 'id' | 'uid'>;

/**
 * 保存が決まりに当たって止まった理由（FR-031）。DB の CHECK とトリガが止め、Repository が読み替える
 */
export type SkillRuleViolation = 'name-taken' | 'parent-invalid' | 'has-children';

/** 決まりに当たった理由を、フォームの項目ごとの誤りにする */
export const fieldErrorsOf = (
  reason: SkillRuleViolation,
  content: SkillContent,
): Partial<Record<SkillField, SkillFieldError>> => {
  if (reason === 'name-taken') return { name: 'name-taken' };
  if (reason === 'has-children')
    return {
      ...(content.role !== null && { role: 'has-children' as const }),
      ...(content.parentId !== null && { parentId: 'has-children' as const }),
    };
  return { parentId: 'parent-invalid' };
};

/** スキルを消す確認のフォームの Server Action が返す結果。消せたときは別の画面へ移る */
export type DeleteSkillResult = { status: 'forbidden' | 'has-children' };

/** 編集・削除のフォームが、入力の項目とは別に送る値 */
export const SKILL_UID_FIELD = 'skillUid';

const NON_NEGATIVE_INTEGER = /^\d{1,4}$/;
const ID = /^[1-9]\d{0,15}$/;

const isSkillRole = (value: string): value is SkillRole =>
  (SKILL_ROLES as readonly string[]).includes(value);

/**
 * フォームの値を、保存する内容に読み替える。上書きは年と月で受け取り、月数で持つ（FR-034）。
 * 年と月の両方が空なら上書きしない。片方だけなら、空の方を 0 とする。役割と親は、空なら持たない
 * （FR-031）
 */
export const parseSkillContent = (
  values: SkillFormValues,
):
  | { ok: true; content: SkillContent }
  | { ok: false; errors: Partial<Record<SkillField, SkillFieldError>> } => {
  const errors: Partial<Record<SkillField, SkillFieldError>> = {};
  const name = values.name.trim();
  if (name === '') errors.name = 'missing';

  const years = values.overrideYears.trim();
  const months = values.overrideMonths.trim();
  let monthsOverride: number | null = null;
  if (years !== '' || months !== '') {
    if (years !== '' && !NON_NEGATIVE_INTEGER.test(years)) errors.overrideYears = 'invalid';
    if (months !== '' && (!NON_NEGATIVE_INTEGER.test(months) || Number(months) > 11)) {
      errors.overrideMonths = 'invalid';
    }
    monthsOverride = Number(years || 0) * 12 + Number(months || 0);
  }

  let role: SkillRole | null = null;
  if (values.role !== '') {
    if (isSkillRole(values.role)) role = values.role;
    else errors.role = 'invalid';
  }

  let parentId: SkillId | null = null;
  if (values.parentId !== '') {
    if (ID.test(values.parentId)) parentId = Number(values.parentId);
    else errors.parentId = 'parent-invalid';
  }

  return Object.keys(errors).length > 0
    ? { ok: false, errors }
    : { ok: true, content: { name, monthsOverride, parentId, role } };
};

export const toSkillFormValues = (skill?: SkillContent): SkillFormValues => {
  const relations = {
    role: skill?.role ?? '',
    parentId: skill?.parentId === null || skill === undefined ? '' : String(skill.parentId),
    unlinkedProjects: '',
  };
  if (!skill || skill.monthsOverride === null) {
    return { name: skill?.name ?? '', overrideYears: '', overrideMonths: '', ...relations };
  }
  return {
    name: skill.name,
    overrideYears: String(Math.floor(skill.monthsOverride / 12)),
    overrideMonths: String(skill.monthsOverride % 12),
    ...relations,
  };
};

/**
 * 保存のときに外す実績の uid。フォームは `,` でつないで送る（#403 の明文化。外すのも
 * 「保存する」を待つ）。読めない値は捨てる
 */
export const unlinkedProjectUidsOf = (values: SkillFormValues): Uid[] =>
  values.unlinkedProjects
    .split(',')
    .map(parseUid)
    .filter((uid): uid is Uid => uid !== null);

/** 子のスキルを 1 つ以上持つスキル。親として、役割と親を持てない（FR-031） */
export const parentIdsOf = (skills: readonly Pick<Skill, 'parentId'>[]): Set<SkillId> =>
  new Set(skills.flatMap((skill) => (skill.parentId === null ? [] : [skill.parentId])));

/**
 * `self` の親に選べるスキル。自分以外で、親も役割も持たないもの（migrations/0029 のトリガ）。
 * 名前の順。登録のときは `self` を null にする
 */
export const parentCandidatesOf = <S extends Skill>(skills: readonly S[], self: SkillId | null) =>
  skills
    .filter((skill) => skill.id !== self && skill.parentId === null && skill.role === null)
    .toSorted((a, b) => a.name.localeCompare(b.name));

/** 既定の並びのまとまり。役割の 13 個の後に、基盤（子を持つスキル）と役割なしを置く */
export type SkillGroupKey = SkillRole | 'provider' | 'none';
const SKILL_GROUP_KEYS: readonly SkillGroupKey[] = [...SKILL_ROLES, 'provider', 'none'];
const SKILL_GROUP_LABELS: Record<SkillGroupKey, string> = {
  ...SKILL_ROLE_LABELS,
  provider: '基盤',
  none: '役割なし',
};

const skillGroupOf = (skill: Skill, parentIds: ReadonlySet<SkillId>): SkillGroupKey =>
  parentIds.has(skill.id) ? 'provider' : (skill.role ?? 'none');

/** 経験年数の長い順。同じなら名前の順 */
const byExperience = (a: SkillSummary, b: SkillSummary) =>
  b.experienceMonths - a.experienceMonths || a.name.localeCompare(b.name);

/**
 * スキルの一覧の既定の並び（#403 の明文化）。役割ごとにまとめ、その中を経験年数の長い順にする。
 * スキルを持たないまとまりは返さない。`parentIds` は、すべてのスキルから求めた親の id
 */
export const groupSkillsByRole = <S extends SkillSummary>(
  skills: readonly S[],
  parentIds: ReadonlySet<SkillId>,
): { key: SkillGroupKey; label: string; skills: S[] }[] =>
  SKILL_GROUP_KEYS.map((key) => ({
    key,
    label: SKILL_GROUP_LABELS[key],
    skills: skills.filter((skill) => skillGroupOf(skill, parentIds) === key).toSorted(byExperience),
  })).filter((group) => group.skills.length > 0);

/**
 * 実績の編集でスキルを選ぶ候補。まとまりは一覧と同じ順にし、まとまりの中は名前の順にする
 * （探すときは名前で見るため。#403 の 2 周目の宣言）
 */
export const skillOptionsByRole = (
  skills: readonly SkillSummary[],
): { id: SkillId; name: string; group: string }[] =>
  groupSkillsByRole(skills, parentIdsOf(skills)).flatMap((group) =>
    group.skills
      .toSorted((a, b) => a.name.localeCompare(b.name))
      .map((skill) => ({ id: skill.id, name: skill.name, group: group.label })),
  );
