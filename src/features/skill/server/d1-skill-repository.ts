import 'server-only';

import type { SkillContent, SkillRole, SkillRuleViolation } from '@/features/skill/domain/skill';
import type { SkillRepository } from '@/features/skill/domain/skill-repository';
import type { CalendarDate, Period } from '@/shared/domain/period';

/**
 * `SkillRepository` の D1 の実装。行の型はこのファイルの中だけに置く（research.md の R3）
 */

type SkillRow = {
  id: number;
  uid: string;
  name: string;
  months_override: number | null;
  parent_id: number | null;
  role: SkillRole | null;
};
type PeriodRow = { skill_id: number; started_on: string; ended_on: string | null };

const SKILL_COLUMNS = 'id, uid, name, months_override, parent_id, role';

const toSkill = (row: SkillRow) => ({
  id: row.id,
  uid: row.uid,
  name: row.name,
  monthsOverride: row.months_override,
  parentId: row.parent_id,
  role: row.role,
});

/** `?1` が指すスキルが子を持つか（FR-031） */
const HAS_CHILDREN = 'EXISTS (SELECT 1 FROM skill AS child WHERE child.parent_id = ?1)';

/**
 * 書き込みが決まりに当たって止まった理由（FR-031）。名前の重複は UNIQUE が、親子と役割は
 * migrations/0029 の CHECK・外部キー・トリガが止める。どれでもなければ null
 */
const violationOf = async (
  db: D1Database,
  error: unknown,
  id: number | null,
  content: SkillContent,
): Promise<SkillRuleViolation | null> => {
  if (!(error instanceof Error)) return null;
  const message = error.message;
  if (message.includes('UNIQUE constraint failed: skill.name')) return 'name-taken';
  const byTrigger = message.includes('skill_parent_role') || message.includes('skill_parent_depth');
  if (byTrigger && id !== null) {
    // 直す行が子を持てば、その行の役割か基盤の誤り。そうでなければ、選んだ基盤の誤り
    const row = await db.prepare(`SELECT ${HAS_CHILDREN} AS has`).bind(id).first<{ has: number }>();
    if (row?.has) return 'has-children';
  }
  // 外部キーと parent_id の CHECK は、選んだ基盤が無いか自分であること。ほかの制約は投げ直す
  const byParentConstraint =
    content.parentId !== null &&
    (message.includes('FOREIGN KEY constraint failed') ||
      message.includes('CHECK constraint failed: parent_id'));
  return byTrigger || byParentConstraint ? 'parent-invalid' : null;
};

export const createD1SkillRepository = (db: D1Database): SkillRepository => ({
  listWithPeriods: async (projects) => {
    const [skills, periods] = await db.batch<SkillRow | PeriodRow>([
      db.prepare(`SELECT ${SKILL_COLUMNS} FROM skill ORDER BY name`),
      db
        .prepare(
          `SELECT ps.skill_id, p.started_on, p.ended_on
           FROM project_skill ps JOIN project p ON p.id = ps.project_id
           WHERE ? = 'all' OR p.status = 'published'`,
        )
        .bind(projects),
    ]);
    const periodsBySkill = new Map<number, Period[]>();
    for (const period of periods.results as PeriodRow[]) {
      const list = periodsBySkill.get(period.skill_id) ?? [];
      list.push({
        startedOn: period.started_on as CalendarDate,
        endedOn: period.ended_on as CalendarDate | null,
      });
      periodsBySkill.set(period.skill_id, list);
    }
    return (skills.results as SkillRow[]).map((row) => ({
      ...toSkill(row),
      periods: periodsBySkill.get(row.id) ?? [],
    }));
  },

  findById: async (id) => {
    const row = await db
      .prepare(`SELECT ${SKILL_COLUMNS} FROM skill WHERE id = ?`)
      .bind(id)
      .first<SkillRow>();
    return row ? toSkill(row) : null;
  },

  findIdByUid: async (uid) =>
    (await db.prepare('SELECT id FROM skill WHERE uid = ?').bind(uid).first<{ id: number }>())
      ?.id ?? null,

  register: async (content) => {
    try {
      const row = await db
        .prepare(
          `INSERT INTO skill (name, months_override, parent_id, role) VALUES (?, ?, ?, ?)
           RETURNING id, uid`,
        )
        .bind(content.name, content.monthsOverride, content.parentId, content.role)
        .first<{ id: number; uid: string }>();
      if (!row) throw new Error('スキルを登録した後に id を読めなかった');
      return { ok: true, id: row.id, uid: row.uid };
    } catch (error) {
      const reason = await violationOf(db, error, null, content);
      if (reason) return { ok: false, reason };
      throw error;
    }
  },

  edit: async (id, content, unlink) => {
    // つながっている実績だけ updated_at を進め、その後につながりを外す
    const touch = db.prepare(
      `UPDATE project SET updated_at = ? WHERE uid = ?
       AND id IN (SELECT project_id FROM project_skill WHERE skill_id = ?)`,
    );
    const remove = db.prepare(
      'DELETE FROM project_skill WHERE skill_id = ? AND project_id = (SELECT id FROM project WHERE uid = ?)',
    );
    try {
      const [result] = await db.batch([
        db
          .prepare(
            'UPDATE skill SET name = ?, months_override = ?, parent_id = ?, role = ? WHERE id = ?',
          )
          .bind(content.name, content.monthsOverride, content.parentId, content.role, id),
        ...unlink.projectUids.flatMap((uid) => [
          touch.bind(unlink.now, uid, id),
          remove.bind(id, uid),
        ]),
      ]);
      // 無いスキルなら、つながりの行も無いので、外す書き込みは何も変えていない
      return (result?.meta.changes ?? 0) > 0 ? { ok: true } : { ok: false, reason: 'not-found' };
    } catch (error) {
      const reason = await violationOf(db, error, id, content);
      if (reason) return { ok: false, reason };
      throw error;
    }
  },

  delete: async (id) => {
    // 写した職務経歴書の resume_project_skill と resume_skill_override は名前を写して
    // 持つため触らない（research.md の R8）。子を持つ親は、実績とのつながりも残す（FR-031）
    const results = await db.batch([
      db.prepare(`DELETE FROM project_skill WHERE skill_id = ?1 AND NOT ${HAS_CHILDREN}`).bind(id),
      db.prepare(`DELETE FROM skill WHERE id = ?1 AND NOT ${HAS_CHILDREN}`).bind(id),
    ]);
    if ((results.at(-1)?.meta.changes ?? 0) > 0) return { ok: true };
    const exists = await db.prepare('SELECT 1 FROM skill WHERE id = ?').bind(id).first();
    return { ok: false, reason: exists ? 'has-children' : 'not-found' };
  },
});
