/**
 * 実績の担当と表示名（specs/001-career-and-project/spec.md の FR-047）。開発の仕事のうち、オーナーが
 * どこを受け持ったか。`project_responsibility.responsibility` の CHECK と同じ値を、ここ 1 か所に置く。
 * 順は入力の選択肢の順と、出すときの順を兼ねる
 */
export const PROJECT_RESPONSIBILITIES = [
  'planning',
  'design',
  'frontend',
  'backend',
  'operation',
  'lead',
] as const;
export type ProjectResponsibility = (typeof PROJECT_RESPONSIBILITIES)[number];

export const PROJECT_RESPONSIBILITY_LABELS: Record<ProjectResponsibility, string> = {
  planning: '企画',
  design: 'デザイン',
  frontend: 'フロントエンド',
  backend: 'バックエンド',
  operation: '運用',
  lead: 'リード',
};

export const isProjectResponsibility = (value: string): value is ProjectResponsibility =>
  (PROJECT_RESPONSIBILITIES as readonly string[]).includes(value);

/** 重なりを除き、決めた順に並べる */
export const sortProjectResponsibilities = (
  values: readonly ProjectResponsibility[],
): ProjectResponsibility[] => PROJECT_RESPONSIBILITIES.filter((value) => values.includes(value));
