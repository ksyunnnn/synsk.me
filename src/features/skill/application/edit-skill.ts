import {
  fieldErrorsOf,
  parseSkillContent,
  type SkillFieldError,
  type SkillField,
  type SkillFormValues,
  type SkillId,
  unlinkedProjectUidsOf,
} from '@/features/skill/domain/skill';
import type { SkillRepository } from '@/features/skill/domain/skill-repository';
import type { Author } from '@/shared/domain/author';

export type EditSkillOutcome =
  | { status: 'saved' }
  | { status: 'forbidden' }
  | { status: 'not-found' }
  | {
      status: 'invalid';
      errors: Partial<Record<SkillField, SkillFieldError>>;
      values: SkillFormValues;
    };

/**
 * スキルの名前・上書きの月数・役割・親を直し、外すと決めた実績とのつながりを外す（FR-031・FR-034、
 * #403）。オーナーでなければ何も書かない（FR-040） */
export const editSkill = async (
  skills: SkillRepository,
  author: Author | null,
  id: SkillId,
  values: SkillFormValues,
  /** 外した実績の `updated_at` に入れる時刻 */
  now: string,
): Promise<EditSkillOutcome> => {
  if (!author) return { status: 'forbidden' };
  const parsed = parseSkillContent(values);
  if (!parsed.ok) return { status: 'invalid', errors: parsed.errors, values };
  const result = await skills.edit(id, parsed.content, {
    projectUids: unlinkedProjectUidsOf(values),
    now,
  });
  if (result.ok) return { status: 'saved' };
  return result.reason === 'not-found'
    ? { status: 'not-found' }
    : { status: 'invalid', errors: fieldErrorsOf(result.reason, parsed.content), values };
};
