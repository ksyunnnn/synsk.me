import 'server-only';

import { getVisitorLifeEvent } from '@/features/activity/server/queries';
import type { ContactPage, ContactPageRef } from '@/features/contact/domain/contact';
import { getVisitorNote } from '@/features/note/server/queries';
import { getVisitorProject } from '@/features/project/server/queries';
import { hasVisitorResume } from '@/features/resume/server/queries';
import { routes } from '@/shared/routes';

/** 実験ページの経路。ファイルの名前だけを使い、実験のコードは読み込まない */
const LAB_PATHS = new Set(
  Object.keys(import.meta.glob('../lab/**/page.tsx')).map(
    (file) => `/${file.slice('../'.length, -'/page.tsx'.length)}`,
  ),
);

/**
 * 問い合わせの対象のページの題名と経路を、訪問者が読めるページから引く（specs/006-contact の
 * FR-014〜FR-016）。訪問者に見せないページと、無いページは null。秘匿化した実績は、訪問者向けの
 * DTO が秘匿化した題を持つ
 */
export const resolveContactPage = async (ref: ContactPageRef): Promise<ContactPage | null> => {
  switch (ref.type) {
    case 'home':
      return { type: ref.type, title: 'トップ', path: routes.home };
    case 'about':
      return { type: ref.type, title: 'about', path: routes.about };
    case 'activities':
      return { type: ref.type, title: 'activity', path: routes.activities };
    case 'project': {
      const project = await getVisitorProject(ref.slug);
      return project && { type: ref.type, title: project.title, path: routes.project(ref.slug) };
    }
    case 'note': {
      const note = await getVisitorNote(ref.slug);
      return note && { type: ref.type, title: note.title, path: routes.note(ref.slug) };
    }
    case 'life-event': {
      const lifeEvent = await getVisitorLifeEvent(ref.slug);
      return (
        lifeEvent && { type: ref.type, title: lifeEvent.title, path: routes.lifeEvent(ref.slug) }
      );
    }
    case 'resume':
      if (ref.slug !== null && !(await hasVisitorResume(ref.slug))) return null;
      return {
        type: ref.type,
        title: '職務経歴書',
        path: ref.slug === null ? null : routes.resume(ref.slug),
      };
    case 'lab': {
      if (!LAB_PATHS.has(ref.path)) return null;
      const name = ref.path.slice(routes.lab.length + 1);
      return {
        type: ref.type,
        title: name === '' ? '実験ページ' : `実験ページ ${name}`,
        path: ref.path,
      };
    }
  }
};
