import 'server-only';

import type {
  MaskedVisitorProject,
  Project,
  ProjectContent,
  ProjectImage,
  ProjectSummary,
  UnmaskedVisitorProject,
} from '@/features/project/domain/project';
import type { ProjectRepository } from '@/features/project/domain/project-repository';
import { readMarkdown } from '@/shared/domain/markdown';
import type { CalendarDate } from '@/shared/domain/period';
import type { SiteStatus } from '@/shared/domain/site-status';
import {
  MASKING_ALLOWED,
  ORGANIZATION_ID_BY_NAME,
  editGuard,
  findOrCreateOrganizationStatements,
  registerGuard,
} from '@/shared/server/organization-repository';
import type { ProjectKind } from '@/shared/domain/project-kind';
import {
  sortProjectResponsibilities,
  type ProjectResponsibility,
} from '@/shared/domain/project-responsibility';

/**
 * `ProjectRepository` の D1 の実装。行の型はこのファイルの中だけに置き、domain の型に
 * 詰め替える（specs/001-career-and-project/research.md の R3）。列と CHECK の正本は
 * migrations/ にある。複数の文は 1 つの `batch()`（1 つのトランザクション）で送る（R2）
 */

type ProjectRow = {
  id: number;
  uid: string;
  slug: string;
  organization_id: number;
  organization_name: string;
  organization_name_masked: string | null;
  title: string;
  title_masked: string;
  is_masked: 0 | 1;
  status: SiteStatus;
  started_on: string;
  ended_on: string | null;
  description: string | null;
  url: string | null;
  repository_url: string | null;
  card_storage_key: string | null;
  updated_at: string;
};

/** オーナーの一覧の列 */
type ProjectListRow = Pick<
  ProjectRow,
  | 'id'
  | 'uid'
  | 'slug'
  | 'title'
  | 'is_masked'
  | 'status'
  | 'started_on'
  | 'ended_on'
  | 'description'
  | 'card_storage_key'
  | 'organization_id'
> & { organization_name: string };

/** 秘匿化しない実績の訪問者向けの列 */
type UnmaskedVisitorRow = {
  slug: string;
  title: string;
  organization_name: string;
  started_on: string;
  ended_on: string | null;
  description: string | null;
  url: string | null;
  repository_url: string | null;
  card_storage_key: string | null;
};

/**
 * 秘匿化した実績の訪問者向けの列。`project.title`・`organization.name`・`project.description`・
 * `project.url`・`project.repository_url`・`project.card_media_id` を持たない（contracts/visitor-project.md）
 */
type MaskedVisitorRow = {
  slug: string;
  title_masked: string;
  /** 取り出しの条件で、NULL の行を読まない */
  organization_name_masked: string;
  started_on: string;
  ended_on: string | null;
};

/** 画像の列。大きさは、分からなければ null */
type MediaRow = { storage_key: string; width: number | null; height: number | null };

/** 並べる画像の列。読む文は `position` の順に並べる */
type ProjectImageRow = { storage_key: string; alt: string; caption: string | null };

const toImages = (rows: unknown[]): ProjectImage[] =>
  (rows as ProjectImageRow[]).map((row) => ({
    storageKey: row.storage_key,
    alt: row.alt,
    caption: row.caption,
  }));

const toPeriod = (row: { started_on: string; ended_on: string | null }) => ({
  startedOn: row.started_on as CalendarDate,
  endedOn: row.ended_on as CalendarDate | null,
});

const toProject = (
  row: ProjectRow,
  kinds: ProjectKind[],
  responsibilities: ProjectResponsibility[],
  skillIds: number[],
  mediaStorageKeys: string[],
  images: ProjectImage[],
): Project => ({
  id: row.id,
  uid: row.uid,
  slug: row.slug,
  organization: {
    id: row.organization_id,
    name: row.organization_name,
    nameMasked: row.organization_name_masked,
  },
  kinds,
  responsibilities,
  title: row.title,
  titleMasked: row.title_masked,
  isMasked: row.is_masked === 1,
  status: row.status,
  period: toPeriod(row),
  description: row.description,
  url: row.url,
  repositoryUrl: row.repository_url,
  skillIds,
  mediaStorageKeys,
  cardMediaKey: row.card_storage_key,
  images,
  updatedAt: row.updated_at,
});

const EDIT_COLUMNS = `
  p.id, p.uid, p.slug, p.organization_id, o.name AS organization_name,
  o.name_masked AS organization_name_masked, p.title, p.title_masked, p.is_masked,
  p.status, p.started_on, p.ended_on, p.description, p.url, p.repository_url,
  cm.storage_key AS card_storage_key, p.updated_at`;

/** 代表画像の行。`card_media_id` は複合の外部キーで、その実績の画像だけを指す */
const CARD_MEDIA_JOIN = 'LEFT JOIN media cm ON cm.id = p.card_media_id';

/**
 * 訪問者に出してよい実績の条件。サイトに載せる実績だけを出す（spec の FR-045）。秘匿化した
 * 実績は、組織が秘匿化した組織名を持つときだけ出す。持たなければ、実際の組織名を出す代わりに
 * 出さない（plan.md の U2 の決定、research.md の R5）。保存のときにも止めるが、DB のトリガは
 * 無いため、取り出すときにも条件にする
 */
const VISITOR_VISIBLE =
  "(p.status = 'published' AND (p.is_masked = 0 OR o.name_masked IS NOT NULL))";

const toResponsibilities = (rows: unknown[]): ProjectResponsibility[] =>
  sortProjectResponsibilities(
    (rows as { responsibility: ProjectResponsibility }[]).map((row) => row.responsibility),
  );

const isSlugTaken = (error: unknown) =>
  error instanceof Error && error.message.includes('UNIQUE constraint failed: project.slug');

export const createD1ProjectRepository = (db: D1Database): ProjectRepository => {
  const organizationStatements = (
    content: ProjectContent,
    guard?: Parameters<typeof findOrCreateOrganizationStatements>[3],
  ) =>
    findOrCreateOrganizationStatements(
      db,
      content.organizationName,
      content.organizationNameMasked,
      guard,
    );

  const contentValues = (content: ProjectContent & { slug: string }) => [
    content.slug,
    content.title,
    content.titleMasked,
    content.isMasked ? 1 : 0,
    content.status,
    content.period.startedOn,
    content.period.endedOn,
    content.description,
    content.url,
    content.repositoryUrl,
  ];

  return {
    findVisitorBySlug: async (slug) => {
      // 秘匿化するかで、読む列を分ける。どちらか一方だけが行を返す（research.md の R5）。
      // サイトに載せない実績は、どちらも返さない（spec の FR-045）
      // 画像の行は秘匿化しない実績のものだけを読む。秘匿化した実績では、画像を指す値も読まない
      // （FR-030）
      const [unmasked, masked, skills, media, responsibilities, kinds, images] = await db.batch<
        | UnmaskedVisitorRow
        | MaskedVisitorRow
        | { name: string }
        | MediaRow
        | { responsibility: ProjectResponsibility }
        | { kind: ProjectKind }
        | ProjectImageRow
      >([
        db
          .prepare(
            `SELECT p.slug, p.title, o.name AS organization_name, p.started_on,
               p.ended_on, p.description, p.url, p.repository_url, cm.storage_key AS card_storage_key
             FROM project p JOIN organization o ON o.id = p.organization_id ${CARD_MEDIA_JOIN}
             WHERE p.slug = ? AND p.status = 'published' AND p.is_masked = 0`,
          )
          .bind(slug),
        db
          .prepare(
            `SELECT p.slug, p.title_masked, o.name_masked AS organization_name_masked,
               p.started_on, p.ended_on
             FROM project p JOIN organization o ON o.id = p.organization_id
             WHERE p.slug = ? AND p.status = 'published' AND p.is_masked = 1
               AND o.name_masked IS NOT NULL`,
          )
          .bind(slug),
        db
          .prepare(
            `SELECT s.name FROM project_skill ps
             JOIN skill s ON s.id = ps.skill_id
             JOIN project p ON p.id = ps.project_id
             WHERE p.slug = ? ORDER BY s.name`,
          )
          .bind(slug),
        db
          .prepare(
            `SELECT m.storage_key, m.width, m.height FROM media m JOIN project p ON p.id = m.project_id
             WHERE p.slug = ? AND p.status = 'published' AND p.is_masked = 0`,
          )
          .bind(slug),
        db
          .prepare(
            `SELECT pr.responsibility FROM project_responsibility pr
             JOIN project p ON p.id = pr.project_id WHERE p.slug = ?`,
          )
          .bind(slug),
        db
          .prepare(
            `SELECT pk.kind FROM project_kind pk
             JOIN project p ON p.id = pk.project_id WHERE p.slug = ? ORDER BY pk.position`,
          )
          .bind(slug),
        db
          .prepare(
            `SELECT m.storage_key, pi.alt, pi.caption FROM project_image pi
             JOIN media m ON m.id = pi.media_id
             JOIN project p ON p.id = pi.project_id
             WHERE p.slug = ? AND p.status = 'published' AND p.is_masked = 0
             ORDER BY pi.position`,
          )
          .bind(slug),
      ]);
      const skillNames = (skills.results as { name: string }[]).map((row) => row.name);

      const kindList = (kinds.results as { kind: ProjectKind }[]).map((row) => row.kind);

      const unmaskedRow = unmasked.results[0] as UnmaskedVisitorRow | undefined;
      if (unmaskedRow) {
        // 本文が指す画像のうち、この実績の画像だけを出す。ほかの持ち主の画像のキーは出さない
        const mediaRows = media.results as MediaRow[];
        const owned = new Set(mediaRows.map((row) => row.storage_key));
        const bodyKeys =
          unmaskedRow.description === null ? [] : readMarkdown(unmaskedRow.description).mediaKeys;
        const bodyMedia = bodyKeys.filter((key) => owned.has(key));
        const listed = toImages(images.results);
        const shown = new Set([
          ...bodyMedia,
          ...listed.map((image) => image.storageKey),
          unmaskedRow.card_storage_key,
        ]);
        const dto: UnmaskedVisitorProject = {
          isMasked: false,
          slug: unmaskedRow.slug,
          kinds: kindList,
          responsibilities: toResponsibilities(responsibilities.results),
          title: unmaskedRow.title,
          organizationName: unmaskedRow.organization_name,
          period: toPeriod(unmaskedRow),
          skills: skillNames,
          body: unmaskedRow.description,
          url: unmaskedRow.url,
          repositoryUrl: unmaskedRow.repository_url,
          media: bodyMedia,
          cardImageKey: unmaskedRow.card_storage_key,
          images: listed,
          dimensions: Object.fromEntries(
            mediaRows.flatMap(({ storage_key, width, height }) =>
              shown.has(storage_key) && width !== null && height !== null
                ? [[storage_key, { width, height }]]
                : [],
            ),
          ),
        };
        return dto;
      }
      const maskedRow = masked.results[0] as MaskedVisitorRow | undefined;
      if (maskedRow) {
        const dto: MaskedVisitorProject = {
          isMasked: true,
          slug: maskedRow.slug,
          kinds: kindList,
          responsibilities: toResponsibilities(responsibilities.results),
          title: maskedRow.title_masked,
          organizationName: maskedRow.organization_name_masked,
          period: toPeriod(maskedRow),
          skills: skillNames,
        };
        return dto;
      }
      return null;
    },

    findAdjacentVisitors: async (slug) => {
      // トップの一覧と同じ並びの日付（始まりの日）と id で比べる（FR-049）。秘匿化した実績では、
      // 実際の題を返さない（FR-022）
      const [previousResult, nextResult] = await db.batch<{ slug: string; title: string }>(
        (['<', '>'] as const).map((op) =>
          db
            .prepare(
              `SELECT p.slug, CASE WHEN p.is_masked = 0 THEN p.title ELSE p.title_masked END AS title
               FROM project c
               JOIN project p ON (p.started_on, p.id) ${op} (c.started_on, c.id)
               JOIN organization o ON o.id = p.organization_id
               WHERE c.slug = ? AND c.status = 'published' AND ${VISITOR_VISIBLE}
               ORDER BY p.started_on ${op === '<' ? 'DESC' : 'ASC'}, p.id ${op === '<' ? 'DESC' : 'ASC'}
               LIMIT 1`,
            )
            .bind(slug),
        ),
      );
      return {
        previous: previousResult.results[0] ?? null,
        next: nextResult.results[0] ?? null,
      };
    },

    findForEdit: async (id) => {
      const [project, kinds, skills, media, responsibilities, images] = await db.batch<
        | ProjectRow
        | { kind: ProjectKind }
        | { skill_id: number }
        | { storage_key: string }
        | { responsibility: ProjectResponsibility }
        | ProjectImageRow
      >([
        db
          .prepare(
            `SELECT ${EDIT_COLUMNS} FROM project p JOIN organization o ON o.id = p.organization_id
             ${CARD_MEDIA_JOIN} WHERE p.id = ?`,
          )
          .bind(id),
        db.prepare('SELECT kind FROM project_kind WHERE project_id = ? ORDER BY position').bind(id),
        db
          .prepare('SELECT skill_id FROM project_skill WHERE project_id = ? ORDER BY skill_id')
          .bind(id),
        db.prepare('SELECT storage_key FROM media WHERE project_id = ? ORDER BY id').bind(id),
        db
          .prepare('SELECT responsibility FROM project_responsibility WHERE project_id = ?')
          .bind(id),
        db
          .prepare(
            `SELECT m.storage_key, pi.alt, pi.caption FROM project_image pi
             JOIN media m ON m.id = pi.media_id WHERE pi.project_id = ? ORDER BY pi.position`,
          )
          .bind(id),
      ]);
      const row = project.results[0] as ProjectRow | undefined;
      const skillIds = (skills.results as { skill_id: number }[]).map((r) => r.skill_id);
      const keys = (media.results as { storage_key: string }[]).map((r) => r.storage_key);
      const kindList = (kinds.results as { kind: ProjectKind }[]).map((r) => r.kind);
      return row
        ? toProject(
            row,
            kindList,
            toResponsibilities(responsibilities.results),
            skillIds,
            keys,
            toImages(images.results),
          )
        : null;
    },

    listOrganizationOptions: async () => {
      const { results } = await db
        .prepare(
          `SELECT o.uid, o.name FROM organization o
           WHERE EXISTS (SELECT 1 FROM project p WHERE p.organization_id = o.id)
           ORDER BY o.name, o.id`,
        )
        .all<{ uid: string; name: string }>();
      return results;
    },

    list: async (filter) => {
      // 絞るときは、実績と画像の両方を同じ条件で読む。`?` に NULL を渡すと、その条件では絞らない
      const kind = filter?.kind ?? null;
      const organizationUid = filter?.organizationUid ?? null;
      const status = filter?.status ?? null;
      const isMasked = filter?.isMasked == null ? null : filter.isMasked ? 1 : 0;
      const where =
        // 行為で絞るときは、どれかの行為が合う実績を出す（issue #429）
        '(?1 IS NULL OR EXISTS (SELECT 1 FROM project_kind pk WHERE pk.project_id = p.id AND pk.kind = ?1))' +
        ' AND (?2 IS NULL OR o.uid = ?2)' +
        ' AND (?3 IS NULL OR p.status = ?3) AND (?4 IS NULL OR p.is_masked = ?4)';
      const [projects, media, skills, kinds] = await db.batch<
        | ProjectListRow
        | { project_id: number; storage_key: string }
        | { project_id: number; skill_id: number }
        | { project_id: number; kind: ProjectKind }
      >([
        db
          .prepare(
            `SELECT p.id, p.uid, p.slug, p.title, p.is_masked, p.status, p.started_on,
               p.ended_on, p.description, cm.storage_key AS card_storage_key,
               p.organization_id, o.name AS organization_name
             FROM project p JOIN organization o ON o.id = p.organization_id ${CARD_MEDIA_JOIN}
             WHERE ${where}
             ORDER BY p.started_on DESC, p.id DESC`,
          )
          .bind(kind, organizationUid, status, isMasked),
        db
          .prepare(
            `SELECT m.project_id, m.storage_key FROM media m JOIN project p ON p.id = m.project_id
             JOIN organization o ON o.id = p.organization_id
             WHERE ${where}
             ORDER BY m.id`,
          )
          .bind(kind, organizationUid, status, isMasked),
        // スキルで絞る・目立たせるための、実績とスキルのつながり（#366 の明文化）
        db.prepare('SELECT project_id, skill_id FROM project_skill ORDER BY skill_id'),
        db.prepare('SELECT project_id, kind FROM project_kind ORDER BY position'),
      ]);
      const kindsByProject = new Map<number, ProjectKind[]>();
      for (const row of kinds.results as { project_id: number; kind: ProjectKind }[]) {
        kindsByProject.set(row.project_id, [
          ...(kindsByProject.get(row.project_id) ?? []),
          row.kind,
        ]);
      }
      const skillsByProject = new Map<number, number[]>();
      for (const row of skills.results as { project_id: number; skill_id: number }[]) {
        skillsByProject.set(row.project_id, [
          ...(skillsByProject.get(row.project_id) ?? []),
          row.skill_id,
        ]);
      }
      const keysByProject = new Map<number, string[]>();
      for (const row of media.results as { project_id: number; storage_key: string }[]) {
        const keys = keysByProject.get(row.project_id) ?? [];
        keys.push(row.storage_key);
        keysByProject.set(row.project_id, keys);
      }
      const rows = projects.results as ProjectListRow[];
      return rows.map((row): ProjectSummary => ({
        id: row.id,
        uid: row.uid,
        slug: row.slug,
        kinds: kindsByProject.get(row.id) ?? [],
        title: row.title,
        isMasked: row.is_masked === 1,
        status: row.status,
        period: toPeriod(row),
        description: row.description,
        mediaStorageKeys: keysByProject.get(row.id) ?? [],
        cardMediaKey: row.card_storage_key,
        organizationId: row.organization_id,
        organizationName: row.organization_name,
        skillIds: skillsByProject.get(row.id) ?? [],
      }));
    },

    register: async (content) => {
      const insert = db
        .prepare(
          `INSERT INTO project (organization_id, slug, title, title_masked, is_masked,
             status, started_on, ended_on, description, url, repository_url)
           SELECT ${ORGANIZATION_ID_BY_NAME}, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
           WHERE ${MASKING_ALLOWED}
           RETURNING id, uid`,
        )
        .bind(
          content.organizationName,
          ...contentValues(content),
          content.isMasked ? 1 : 0,
          content.organizationName,
        );
      // スキルのつながりは、実績の行が入ったときだけ入る。無い id のスキルはつながない
      const linkSkills = content.skillIds.map((skillId) =>
        db
          .prepare(
            `INSERT INTO project_skill (project_id, skill_id)
             SELECT p.id, s.id FROM project p, skill s WHERE p.slug = ? AND s.id = ?`,
          )
          .bind(content.slug, skillId),
      );
      // 行為も、実績の行が入ったときだけ入る。入力した順を position に持つ（issue #429）
      const linkKinds = content.kinds.map((kind, position) =>
        db
          .prepare(
            `INSERT INTO project_kind (project_id, kind, position)
             SELECT id, ?, ? FROM project WHERE slug = ?`,
          )
          .bind(kind, position, content.slug),
      );
      const linkResponsibilities = content.responsibilities.map((responsibility) =>
        db
          .prepare(
            `INSERT INTO project_responsibility (project_id, responsibility)
             SELECT id, ? FROM project WHERE slug = ?`,
          )
          .bind(responsibility, content.slug),
      );
      const statements = [...organizationStatements(content, registerGuard(content)), insert];
      try {
        const results = await db.batch<{ id: number; uid: string }>([
          ...statements,
          ...linkKinds,
          ...linkResponsibilities,
          ...linkSkills,
        ]);
        const row = results[statements.length - 1]?.results[0];
        return row === undefined
          ? { ok: false, reason: 'masked-name-required' }
          : { ok: true, id: row.id, uid: row.uid };
      } catch (error) {
        if (isSlugTaken(error)) return { ok: false, reason: 'slug-taken' };
        throw error;
      }
    },

    edit: async (id, content, { openedUpdatedAt, now }) => {
      const update = db
        .prepare(
          `UPDATE project SET organization_id = ${ORGANIZATION_ID_BY_NAME}, slug = ?,
             title = ?, title_masked = ?, is_masked = ?, status = ?, started_on = ?, ended_on = ?,
             description = ?, url = ?, repository_url = ?, updated_at = ?
           WHERE id = ? AND updated_at = ? AND ${MASKING_ALLOWED}`,
        )
        .bind(
          content.organizationName,
          ...contentValues(content),
          now,
          id,
          openedUpdatedAt,
          content.isMasked ? 1 : 0,
          content.organizationName,
        );
      // 行為・担当・スキルのつながり・並べる画像の入れ直しは、上の UPDATE が当たったときだけ働く（research.md の R7）。
      // UPDATE が当たると、更新日時が `now` になる
      const updated = 'EXISTS (SELECT 1 FROM project WHERE id = ? AND updated_at = ?)';
      const relinkSkills = [
        db
          .prepare(`DELETE FROM project_kind WHERE project_id = ? AND ${updated}`)
          .bind(id, id, now),
        ...content.kinds.map((kind, position) =>
          db
            .prepare(
              `INSERT INTO project_kind (project_id, kind, position)
               SELECT id, ?, ? FROM project WHERE id = ? AND updated_at = ?`,
            )
            .bind(kind, position, id, now),
        ),
        db
          .prepare(`DELETE FROM project_responsibility WHERE project_id = ? AND ${updated}`)
          .bind(id, id, now),
        ...content.responsibilities.map((responsibility) =>
          db
            .prepare(
              `INSERT INTO project_responsibility (project_id, responsibility)
               SELECT id, ? FROM project WHERE id = ? AND updated_at = ?`,
            )
            .bind(responsibility, id, now),
        ),
        db
          .prepare(`DELETE FROM project_skill WHERE project_id = ? AND ${updated}`)
          .bind(id, id, now),
        ...content.skillIds.map((skillId) =>
          db
            .prepare(
              `INSERT INTO project_skill (project_id, skill_id)
               SELECT p.id, s.id FROM project p, skill s
               WHERE p.id = ? AND p.updated_at = ? AND s.id = ?`,
            )
            .bind(id, now, skillId),
        ),
        db
          .prepare(`DELETE FROM project_image WHERE project_id = ? AND ${updated}`)
          .bind(id, id, now),
        // その実績の画像だけを入れる。ほかのキーと、開いた後に消された画像は入れない
        ...content.images.map((image, position) =>
          db
            .prepare(
              `INSERT INTO project_image (project_id, media_id, position, alt, caption)
               SELECT p.id, m.id, ?, ?, ? FROM project p JOIN media m ON m.project_id = p.id
               WHERE p.id = ? AND p.updated_at = ? AND m.storage_key = ?`,
            )
            .bind(position, image.alt, image.caption, id, now, image.storageKey),
        ),
      ];
      const statements = [
        ...organizationStatements(content, editGuard('project', id, openedUpdatedAt, content)),
        update,
      ];
      let changes: number;
      try {
        const results = await db.batch([...statements, ...relinkSkills]);
        changes = results[statements.length - 1]?.meta.changes ?? 0;
      } catch (error) {
        if (isSlugTaken(error)) return { ok: false, reason: 'slug-taken' };
        throw error;
      }
      if (changes > 0) return { ok: true };

      // 当たらなかった理由を見分ける。行が無ければ消されていた。更新日時が違えば、先に
      // 書き換えられていた
      const current = await db
        .prepare('SELECT updated_at FROM project WHERE id = ?')
        .bind(id)
        .first<{ updated_at: string }>();
      if (!current) return { ok: false, reason: 'not-found' };
      return current.updated_at === openedUpdatedAt
        ? { ok: false, reason: 'masked-name-required' }
        : { ok: false, reason: 'conflict' };
    },

    delete: async (id) => {
      // 外部キーは NO ACTION のため、子の行を先に空にするか消す（research.md の R8）。
      // 写した職務経歴書の行は残す。消す画像のキーは、同じ batch() の最初の文で読む
      const [media, ...results] = await db.batch<{ storage_key: string }>([
        db.prepare('SELECT storage_key FROM media WHERE project_id = ? ORDER BY id').bind(id),
        db.prepare('UPDATE resume_project SET project_id = NULL WHERE project_id = ?').bind(id),
        db.prepare('UPDATE project SET card_media_id = NULL WHERE id = ?').bind(id),
        db.prepare('DELETE FROM project_skill WHERE project_id = ?').bind(id),
        db.prepare('DELETE FROM project_kind WHERE project_id = ?').bind(id),
        db.prepare('DELETE FROM project_responsibility WHERE project_id = ?').bind(id),
        db.prepare('DELETE FROM project_image WHERE project_id = ?').bind(id),
        db.prepare('DELETE FROM media WHERE project_id = ?').bind(id),
        db.prepare('DELETE FROM project WHERE id = ?').bind(id),
      ]);
      if ((results.at(-1)?.meta.changes ?? 0) === 0) return { ok: false };
      return { ok: true, storageKeys: (media?.results ?? []).map((row) => row.storage_key) };
    },

    addMedia: async (id, { storageKey, size, dimensions }, { asCardImage }) => {
      const insert = db
        .prepare(
          `INSERT INTO media (project_id, storage_key, size, width, height)
           SELECT id, ?, ?, ?, ? FROM project WHERE id = ?`,
        )
        .bind(storageKey, size, dimensions?.width ?? null, dimensions?.height ?? null, id);
      const setCard = db
        .prepare(
          `UPDATE project SET card_media_id = (SELECT id FROM media WHERE project_id = ?1 AND storage_key = ?2)
           WHERE id = ?1`,
        )
        .bind(id, storageKey);
      const [result] = await db.batch(asCardImage ? [insert, setCard] : [insert]);
      return { ok: (result?.meta.changes ?? 0) > 0 };
    },

    changeCardImage: async (id, storageKey) => {
      const result =
        storageKey === null
          ? await db.prepare('UPDATE project SET card_media_id = NULL WHERE id = ?').bind(id).run()
          : await db
              .prepare(
                `UPDATE project SET card_media_id = m.id FROM media m
                 WHERE project.id = ?1 AND m.project_id = ?1 AND m.storage_key = ?2`,
              )
              .bind(id, storageKey)
              .run();
      if (result.meta.changes > 0) return { ok: true };
      const exists = await db.prepare('SELECT 1 FROM project WHERE id = ?').bind(id).first();
      return { ok: false, reason: exists === null ? 'not-found' : 'media-not-owned' };
    },

    deleteMedia: async (id, storageKey) => {
      // 代表画像と並べる画像の外部キーが指す行は消せないため、同じ batch() の中で先に外す。並べる画像を
      // 外すときは、代表画像を外すときと同じく更新日時を進め、開いたままの別の画面の保存を止める（FR-042）
      const listed = `SELECT pi.media_id FROM project_image pi JOIN media m ON m.id = pi.media_id
        WHERE pi.project_id = ?1 AND m.storage_key = ?2`;
      const results = await db.batch([
        db
          .prepare(
            `UPDATE project SET card_media_id = NULL
             WHERE id = ?1 AND card_media_id IN (SELECT id FROM media WHERE project_id = ?1 AND storage_key = ?2)`,
          )
          .bind(id, storageKey),
        db
          .prepare(
            `UPDATE project SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
             WHERE id = ?1 AND EXISTS (${listed})`,
          )
          .bind(id, storageKey),
        db
          .prepare(`DELETE FROM project_image WHERE project_id = ?1 AND media_id IN (${listed})`)
          .bind(id, storageKey),
        db
          .prepare('DELETE FROM media WHERE project_id = ? AND storage_key = ?')
          .bind(id, storageKey),
      ]);
      const deleted = results.at(-1);
      if ((deleted?.meta.changes ?? 0) > 0) return { ok: true };
      const exists = await db.prepare('SELECT 1 FROM project WHERE id = ?').bind(id).first();
      return { ok: false, reason: exists === null ? 'not-found' : 'media-not-owned' };
    },

    hasSlug: async (slug) =>
      (await db
        .prepare(
          `SELECT 1 AS found FROM project p JOIN organization o ON o.id = p.organization_id
           WHERE p.slug = ? AND ${VISITOR_VISIBLE}`,
        )
        .bind(slug)
        .first()) !== null,

    findIdByUid: async (uid) =>
      (await db.prepare('SELECT id FROM project WHERE uid = ?').bind(uid).first<{ id: number }>())
        ?.id ?? null,
  };
};
