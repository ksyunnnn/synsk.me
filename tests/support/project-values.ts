import type { Project, ProjectContent } from '@/features/project/domain/project';
import type { CalendarDate } from '@/shared/domain/period';

/**
 * 単体と workerd の検査が使う、作り物の実績の値。値はすべて作り物。
 * 検査が気にしない項目は既定の値で埋め、検査は気にする項目だけを渡す。
 * 実績の型に項目が増減したときに直すのは、この 2 つの関数だけになる
 */

/** Repository の登録・編集に渡す中身 */
export const aProjectContent = (
  overrides: Partial<ProjectContent & { slug: string }> = {},
): ProjectContent & { slug: string } => ({
  organizationName: '作り物株式会社',
  organizationNameMasked: 'ある会社',
  kinds: ['develop'],
  responsibilities: [],
  title: '作り物の受託開発',
  titleMasked: '業務システムの開発',
  isMasked: true,
  status: 'draft',
  period: { startedOn: '2021-04-01' as CalendarDate, endedOn: null },
  description: '作り物の本文',
  url: 'https://example.com/fake',
  repositoryUrl: null,
  skillIds: [],
  images: [],
  slug: crypto.randomUUID(),
  ...overrides,
});

/** Repository が返す、保存された実績 */
export const aProject = (overrides: Partial<Project> = {}): Project => ({
  id: 1,
  uid: '0123456789abcdef0123456789abcdef',
  slug: '0b6f3c1e-1111-4222-8333-444455556666',
  organization: { id: 1, name: '作り物株式会社', nameMasked: 'ある会社' },
  kinds: ['develop'],
  responsibilities: [],
  title: '作り物の受託開発',
  titleMasked: '業務システムの開発',
  isMasked: true,
  status: 'draft',
  period: { startedOn: '2021-04-01' as CalendarDate, endedOn: null },
  description: null,
  url: null,
  repositoryUrl: null,
  skillIds: [],
  mediaStorageKeys: [],
  cardMediaKey: null,
  images: [],
  updatedAt: '2026-11-01T00:00:00.000Z',
  ...overrides,
});
