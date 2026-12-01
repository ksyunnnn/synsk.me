import type {
  Skill,
  SkillContent,
  SkillId,
  SkillRuleViolation,
  SkillWithPeriods,
} from '@/features/skill/domain/skill';
import type { Uid } from '@/shared/domain/uid';

/**
 * スキルの取り出し方と保存の仕方（docs/SOFTWARE_DESIGN.md の Repository）。
 * D1 の実装は src/features/skill/server/d1-skill-repository.ts にある
 */
export type SkillRepository = {
  /**
   * スキルと、そのスキルをつないだ実績の期間。名前の順。子をつないだ実績の期間は親に含めない。
   * `published` はサイトに載せる実績の期間だけを読み、サイトで訪問者に出す経験年数に使う。
   * `all` はすべての実績の期間を読み、管理画面に使う
   * （specs/001-career-and-project/spec.md の FR-033）
   */
  listWithPeriods: (projects: 'all' | 'published') => Promise<SkillWithPeriods[]>;
  findById: (id: SkillId) => Promise<Skill | null>;
  /** 管理画面の URL とフォームの uid が指すスキルの id。無ければ null */
  findIdByUid: (uid: Uid) => Promise<SkillId | null>;
  /**
   * 大文字と小文字だけ違う名前のスキルがあるか、親子と役割の決まりに当たれば登録しない（FR-031）
   */
  register: (
    content: SkillContent,
  ) => Promise<{ ok: true; id: SkillId; uid: Uid } | { ok: false; reason: SkillRuleViolation }>;
  /**
   * 直した内容を書き、`unlink.projectUids` の実績とのつながりを外す。1 回の書き込みにまとめ、
   * どれかが止まれば何も書かない。外した実績は `updated_at` を `unlink.now` にし、実績の画面が
   * 開いた後の変化として気づけるようにする（実績の保存は `updated_at` で先の保存を見分ける）
   */
  edit: (
    id: SkillId,
    content: SkillContent,
    unlink: { projectUids: readonly Uid[]; now: string },
  ) => Promise<{ ok: true } | { ok: false; reason: SkillRuleViolation | 'not-found' }>;
  /**
   * 実績とのつながりを先に消してから消す（research.md の R8）。子のスキルを持つ親のスキルは
   * 消さない（FR-031）。子を持つかは SQL で確かめる
   */
  delete: (
    id: SkillId,
  ) => Promise<{ ok: true } | { ok: false; reason: 'has-children' | 'not-found' }>;
};
