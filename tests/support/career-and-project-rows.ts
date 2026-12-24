import { PERSONAL_ORGANIZATION_ID } from '../../src/shared/domain/organization.ts';
import type { ProjectKind } from '../../src/shared/domain/project-kind.ts';
import type { ProjectResponsibility } from '../../src/shared/domain/project-responsibility.ts';

/**
 * workerd と結合の検査が、作り物の組織・職歴・実績・学歴・スキルの行を D1 に入れる道具。
 * 値はすべて作り物。省いた列は、検査が値を気にしないときの既定の値で入れる。
 *
 * 行は Repository を通さずに SQL で入れる。Repository の検査の前提を、検査する実装に
 * 頼らずに作るため。各関数は入れた行の id を返す。
 */

const insertReturningId = async (
  db: D1Database,
  table: string,
  values: Record<string, string | number | null>,
): Promise<number> => {
  const columns = Object.keys(values);
  const row = await db
    .prepare(
      `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')}) RETURNING id`,
    )
    .bind(...Object.values(values))
    .first<{ id: number }>();
  if (!row) throw new Error(`${table} に行を入れられなかった`);
  return row.id;
};

/**
 * 入れた行の uid。管理画面の URL とフォームは主キーでなく uid で行を指す
 * （migrations/0011_add_uid_for_dash_url.sql）。uid は DB が入れるため、入れた後に読む
 */
export const uidOf = async (db: D1Database, table: string, id: number): Promise<string> => {
  const row = await db
    .prepare(`SELECT uid FROM ${table} WHERE id = ?`)
    .bind(id)
    .first<{ uid: string }>();
  if (!row) throw new Error(`${table} に id ${id} の行がない`);
  return row.uid;
};

/**
 * 実績の編集フォームが送る値を、D1 の行から作る。結合の検査が、JavaScript なしのブラウザと同じ
 * 形で編集のフォームを送るときに使う。秘匿化するかは送らない。行為は入力した順でつなぐ
 * （issue #429）
 */
export const readProjectFormValues = async (
  db: D1Database,
  id: number,
): Promise<Record<string, string>> => {
  const row = await db
    .prepare(
      `SELECT p.*, o.name AS organization_name, o.name_masked AS organization_name_masked,
         (SELECT group_concat(kind) FROM (SELECT kind FROM project_kind WHERE project_id = p.id ORDER BY position)) AS kinds,
         (SELECT group_concat(responsibility) FROM project_responsibility WHERE project_id = p.id) AS responsibilities
       FROM project p JOIN organization o ON o.id = p.organization_id WHERE p.id = ?`,
    )
    .bind(id)
    .first<Record<string, string | null>>();
  if (!row) throw new Error(`project に id ${id} の行がない`);
  return {
    openedUpdatedAt: row.updated_at ?? '',
    organizationName: row.organization_name ?? '',
    organizationNameMasked: row.organization_name_masked ?? '',
    kinds: row.kinds ?? '',
    responsibilities: row.responsibilities ?? '',
    title: row.title ?? '',
    titleMasked: row.title_masked ?? '',
    startedOn: row.started_on ?? '',
    endedOn: row.ended_on ?? '',
    description: row.description ?? '',
    url: row.url ?? '',
    slug: row.slug ?? '',
    status: row.status ?? '',
  };
};

export type OrganizationRowInput = { name?: string; nameMasked?: string | null };

export const insertOrganization = (
  db: D1Database,
  { name = '作り物株式会社', nameMasked = 'ある会社' }: OrganizationRowInput = {},
) => insertReturningId(db, 'organization', { name, name_masked: nameMasked });

/** 個人の組織を、src/shared/domain/organization.ts の定数の id で入れる（research.md の R9） */
export const insertPersonalOrganization = (
  db: D1Database,
  { name = '作り物の個人', nameMasked = '個人' }: OrganizationRowInput = {},
) =>
  insertReturningId(db, 'organization', {
    id: PERSONAL_ORGANIZATION_ID,
    name,
    name_masked: nameMasked,
  });

export type CareerRowInput = {
  organizationId: number;
  role?: string;
  startedOn?: string;
  endedOn?: string | null;
  description?: string | null;
  url?: string | null;
  /** 省くと列の既定（秘匿化する）で入れる */
  isMasked?: boolean;
  /** 省くと列の既定（サイトに載せない）で入れる */
  status?: 'draft' | 'published';
};

export const insertCareer = (
  db: D1Database,
  {
    organizationId,
    role = '作り物の肩書',
    startedOn = '2020-04-01',
    endedOn = null,
    description = null,
    url = null,
    isMasked,
    status,
  }: CareerRowInput,
) =>
  insertReturningId(db, 'career', {
    organization_id: organizationId,
    role,
    started_on: startedOn,
    ended_on: endedOn,
    description,
    url,
    ...(isMasked === undefined ? {} : { is_masked: isMasked ? 1 : 0 }),
    ...(status === undefined ? {} : { status }),
  });

export type ProjectRowInput = {
  organizationId: number;
  /** 行為。入れた順に position を 0 から振る。省くと開発だけ（issue #429） */
  kinds?: ProjectKind[];
  /** 担当。省くと付けない（issue #473） */
  responsibilities?: ProjectResponsibility[];
  slug?: string;
  title?: string;
  titleMasked?: string;
  startedOn?: string;
  endedOn?: string | null;
  description?: string | null;
  url?: string | null;
  repositoryUrl?: string | null;
  /** 省くと列の既定（秘匿化する）で入れる */
  isMasked?: boolean;
  /** 省くと列の既定（サイトに載せない）で入れる */
  status?: 'draft' | 'published';
};

export const insertProject = async (
  db: D1Database,
  {
    organizationId,
    kinds = ['develop'],
    responsibilities = [],
    slug = crypto.randomUUID(),
    title = '作り物の受託開発',
    titleMasked = '業務システムの開発',
    startedOn = '2021-04-01',
    endedOn = null,
    description = null,
    url = null,
    repositoryUrl = null,
    isMasked,
    status,
  }: ProjectRowInput,
) => {
  const id = await insertReturningId(db, 'project', {
    organization_id: organizationId,
    slug,
    title,
    title_masked: titleMasked,
    started_on: startedOn,
    ended_on: endedOn,
    description,
    url,
    repository_url: repositoryUrl,
    ...(isMasked === undefined ? {} : { is_masked: isMasked ? 1 : 0 }),
    ...(status === undefined ? {} : { status }),
  });
  for (const [position, kind] of kinds.entries()) {
    await db
      .prepare('INSERT INTO project_kind (project_id, kind, position) VALUES (?, ?, ?)')
      .bind(id, kind, position)
      .run();
  }
  for (const responsibility of responsibilities) {
    await db
      .prepare('INSERT INTO project_responsibility (project_id, responsibility) VALUES (?, ?)')
      .bind(id, responsibility)
      .run();
  }
  return id;
};

export type EducationRowInput = {
  school?: string;
  department?: string | null;
  startedOn?: string;
  endedOn?: string | null;
  remarks?: string | null;
};

export const insertEducation = (
  db: D1Database,
  {
    school = '作り物大学',
    department = null,
    startedOn = '2014-04-01',
    endedOn = '2018-03-31',
    remarks = null,
  }: EducationRowInput = {},
) =>
  insertReturningId(db, 'education', {
    school,
    department,
    started_on: startedOn,
    ended_on: endedOn,
    remarks,
  });

export type SkillRowInput = {
  name?: string;
  monthsOverride?: number | null;
  parentId?: number | null;
  role?: string | null;
};

export const insertSkill = (
  db: D1Database,
  { name = 'TypeScript', monthsOverride = null, parentId = null, role = null }: SkillRowInput = {},
) =>
  insertReturningId(db, 'skill', {
    name,
    months_override: monthsOverride,
    parent_id: parentId,
    role,
  });

/** 実績にスキルをつなぐ */
export const linkProjectSkill = async (db: D1Database, projectId: number, skillId: number) => {
  await db
    .prepare('INSERT INTO project_skill (project_id, skill_id) VALUES (?, ?)')
    .bind(projectId, skillId)
    .run();
};

/**
 * 001 の表の行をすべて消す。外部キーは NO ACTION のため、子の行から消す
 * （research.md の R8）。`project.card_media_id` から `media` への外部キーは検査を
 * トランザクションの終わりに送るため、1 つの batch で消す（migration 0008）
 */
export const deleteCareerAndProjectRows = async (db: D1Database) => {
  await db.batch(
    [
      'UPDATE resume_career SET career_id = NULL',
      'UPDATE resume_project SET project_id = NULL',
      'UPDATE resume_education SET education_id = NULL',
      'DELETE FROM project_skill',
      'DELETE FROM project_kind',
      'DELETE FROM project_responsibility',
      'DELETE FROM project_image',
      'UPDATE project SET card_media_id = NULL',
      'DELETE FROM media WHERE project_id IS NOT NULL OR career_id IS NOT NULL',
      'DELETE FROM project',
      'DELETE FROM career',
      'DELETE FROM education',
      'DELETE FROM skill',
      'DELETE FROM organization',
    ].map((sql) => db.prepare(sql)),
  );
};
