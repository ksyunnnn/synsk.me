import type { ProjectKind } from '@/shared/domain/project-kind';
import type { SiteStatus } from '@/shared/domain/site-status';

type QueryValues = Record<string, string | null | undefined>;

const withQuery = (path: string, values: QueryValues) => {
  const [pathname = '', search = ''] = path.split('?');
  const query = new URLSearchParams(search);
  for (const [name, value] of Object.entries(values)) {
    if (value !== null && value !== undefined) query.set(name, value);
  }
  return query.size === 0 ? pathname : `${pathname}?${query}`;
};

// フォームから届く値は書き換えられうるので、許した名前だけを引き継ぐ
const pickQueryValues = (submittedQuery: string, allowedNames: readonly string[]): QueryValues => {
  const submitted = new URLSearchParams(submittedQuery);
  return Object.fromEntries(allowedNames.map((name) => [name, submitted.get(name) || null]));
};

export const withNotice = (path: string, notice: string) => withQuery(path, { [notice]: '1' });

interface SelectedOptions {
  /** 画面に出す知らせの名前（`saved` など） */
  notice?: string;
  noticeValue?: string;
  /** 送った時点の一覧の検索の値 */
  returnQuery?: string;
}

const dashCollection = <const C extends string>(
  collection: C,
  viewQueryNames: readonly string[] = [],
) => {
  const list = `/dash/${collection}` as const;
  return {
    list,
    new: `${list}/new` as const,
    row: (uid: string) => `${list}/${uid}`,
    // 1 件の画面は、一覧の右に出す（#366）
    selected: (
      uid: string,
      { notice, noticeValue = '1', returnQuery = '' }: SelectedOptions = {},
    ) =>
      withQuery(list, {
        selected: uid,
        ...(notice && { [notice]: noticeValue }),
        ...pickQueryValues(returnQuery, viewQueryNames),
      }),
    delete: (uid: string) => `${list}/${uid}/delete`,
    missing: (uid: string) => `${list}/${uid}/missing`,
  };
};

type ResumeEntryKind = 'careers' | 'projects' | 'educations';

const RESUME_ENTRY_VIEW_QUERY_NAMES: Record<ResumeEntryKind, readonly string[]> = {
  careers: ['view'],
  projects: ['orgName', 'kind', 'view'],
  educations: [],
};

const resumes = dashCollection('resumes');
const notes = dashCollection('notes');
const projects = dashCollection('projects', ['kind', 'org', 'status', 'masked', 'skill', 'view']);

/**
 * 識別子は符号化しない。要る呼び手が、符号化してから渡す。`src/proxy.ts` の `config.matcher` は静的な値しか
 * 書けないので、ここから取らない（https://nextjs.org/docs/app/api-reference/file-conventions/proxy#matcher）
 */
export const routes = {
  home: '/',
  top: '/',
  about: '/about',
  contact: '/contact',
  privacy: '/privacy',
  activities: '/activities',
  recentActivitiesJson: '/activities/recent',
  lab: '/lab',
  labPage: (...segments: string[]) => ['/lab', ...segments].join('/'),

  project: (slug: string) => `/projects/${slug}`,
  projectMissing: (slug: string) => `/projects/${slug}/missing`,
  projectMedia: (slug: string, key: string) => `/projects/${slug}/media/${key}`,
  lifeEvent: (slug: string) => `/life-events/${slug}`,
  lifeEventMissing: (slug: string) => `/life-events/${slug}/missing`,
  lifeEventMedia: (slug: string, key: string) => `/life-events/${slug}/media/${key}`,
  resume: (slug: string) => `/resume/${slug}`,
  resumeMissing: (slug: string) => `/resume/${slug}/missing`,
  resumeMedia: (slug: string, key: string) => `/resume/${slug}/media/${key}`,
  note: (slug: string) => `/notes/${slug}`,
  noteFeed: '/feed.xml',
  noteMissing: (slug: string) => `/notes/${slug}/missing`,
  noteMediaBase: (slug: string) => `/notes/${slug}/media`,

  dash: {
    index: '/dash',
    forbidden: '/dash/forbidden',
    rowMissing: (collection: string, uid: string) => `/dash/${collection}/${uid}/missing`,
    careers: dashCollection('careers', ['view']),
    projects: {
      ...projects,
      // 条件は uid で指す。数字の id は URL に出さない（ADR-0051）
      listBy: ({
        kind,
        organizationUid,
        status = null,
        isMasked = null,
        skillUid = null,
        view = null,
        selected = null,
      }: {
        kind: ProjectKind | null;
        organizationUid: string | null;
        status?: SiteStatus | null;
        isMasked?: boolean | null;
        skillUid?: string | null;
        view?: 'timeline' | null;
        selected?: string | null;
      }) =>
        withQuery(projects.list, {
          selected,
          kind,
          org: organizationUid,
          status,
          masked: isMasked === null ? null : String(isMasked),
          skill: skillUid,
          view,
        }),
      ownerOnlyMedia: (uid: string, key: string) => `${projects.row(uid)}/media/${key}`,
    },
    educations: dashCollection('educations'),
    skills: dashCollection('skills'),
    organizations: dashCollection('organizations'),
    resumes: {
      ...resumes,
      preview: (uid: string) => `${resumes.row(uid)}/preview`,
      skills: (uid: string) => `${resumes.row(uid)}/skills`,
      entries: (uid: string, kind: ResumeEntryKind) => `${resumes.row(uid)}/${kind}`,
      entrySelected: (uid: string, kind: ResumeEntryKind, rowUid: string, returnQuery = '') =>
        withQuery(`${resumes.row(uid)}/${kind}`, {
          selected: rowUid,
          ...pickQueryValues(returnQuery, RESUME_ENTRY_VIEW_QUERY_NAMES[kind]),
        }),
      entryNew: (uid: string, kind: ResumeEntryKind) => `${resumes.row(uid)}/${kind}/new`,
      entry: (uid: string, kind: ResumeEntryKind, rowUid: string) =>
        `${resumes.row(uid)}/${kind}/${rowUid}`,
      entryMissing: (uid: string, kind: ResumeEntryKind, rowUid: string) =>
        `${resumes.row(uid)}/${kind}/${rowUid}/missing`,
    },
    notes: {
      ...notes,
      preview: (uid: string) => `${notes.row(uid)}/preview`,
      previewMediaBase: (uid: string) => `${notes.row(uid)}/preview/media`,
      revisions: (uid: string) => `${notes.row(uid)}/revisions`,
      revision: (uid: string, revisionUid: string) => `${notes.row(uid)}/revisions/${revisionUid}`,
      revisionMissing: (uid: string, revisionUid: string) =>
        `${notes.row(uid)}/revisions/${revisionUid}/missing`,
    },
    lifeEvents: dashCollection('life-events'),
    activities: dashCollection('activities'),
    contacts: '/dash/contacts',
  },
} as const;
