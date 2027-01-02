'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { PaneToggle } from '@/shared/components/dash-panes';
import { useDraftKeys } from '@/shared/components/drafts';
import { cn } from '@/lib/utils';
import { routes } from '@/shared/routes';

/**
 * 管理画面の Sidebar。オブジェクトを 4 つのまとまり（職務経歴書・経歴・サイトの発信・問い合わせ）に分けて並べる。
 * 階層は 2 段まで（HIG Sidebars）。開いている経路を強調し続ける（HIG Split views）
 */
const GROUPS = [
  {
    label: '職務経歴書',
    items: [{ href: routes.dash.resumes.list, label: '職務経歴書' }],
  },
  {
    label: '経歴',
    items: [
      { href: routes.dash.projects.list, label: '実績' },
      { href: routes.dash.careers.list, label: '職歴' },
      { href: routes.dash.organizations.list, label: '組織' },
      { href: routes.dash.educations.list, label: '学歴' },
      { href: routes.dash.skills.list, label: 'スキル' },
    ],
  },
  {
    label: 'サイトの発信',
    items: [
      { href: routes.dash.notes.list, label: 'note' },
      { href: routes.dash.lifeEvents.list, label: 'life event' },
      { href: routes.dash.activities.list, label: 'activity' },
    ],
  },
  {
    label: '問い合わせ',
    items: [{ href: routes.dash.contacts, label: '送信の記録' }],
  },
] as const;

/** 直しかけの鍵の頭と、その直しかけがある項目 */
const DRAFT_OWNERS: Record<string, string> = {
  project: routes.dash.projects.list,
  career: routes.dash.careers.list,
  organization: routes.dash.organizations.list,
  education: routes.dash.educations.list,
  skill: routes.dash.skills.list,
  'resume-project': routes.dash.resumes.list,
  'resume-career': routes.dash.resumes.list,
  'resume-education': routes.dash.resumes.list,
};

export const DashSidebar = () => {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);
  // 狭い画面では項目が横に並び、収まらない。開いている項目が見える位置まで送る
  useEffect(() => {
    const nav = navRef.current;
    const current = nav?.querySelector('[aria-current="page"]');
    if (!nav || !current) return;
    const navRect = nav.getBoundingClientRect();
    const rect = current.getBoundingClientRect();
    nav.scrollLeft += rect.left + rect.width / 2 - (navRect.left + navRect.width / 2);
  }, [pathname]);
  // どの項目に直しかけがあるか。保存は 1 件ずつなので、残っている場所を見失わないようにする
  const drafted = new Set(
    useDraftKeys()
      .filter((key) => !key.endsWith(':new'))
      .map((key) => DRAFT_OWNERS[key.split(':')[0]]),
  );
  return (
    <nav
      ref={navRef}
      aria-label="管理する項目"
      className="glass flex gap-1 overflow-x-auto rounded-3xl p-2 text-dash-small dash-md:sticky dash-md:top-4 dash-md:max-h-[calc(100dvh-2rem)] dash-md:flex-col dash-md:gap-6 dash-md:overflow-y-auto dash-md:p-3"
    >
      <div className="flex shrink-0 items-center justify-between">
        <Link
          href={routes.dash.index}
          className="shrink-0 rounded-xl px-3 py-1.5 font-semibold focus-visible:outline-2 focus-visible:outline-dash-focus dash-md:py-2"
        >
          管理画面
        </Link>
        {/* 広い画面では Sidebar を隠せる（HIG Sidebars） */}
        <PaneToggle pane="sidebar" className="hidden dash-md:flex" />
      </div>
      {GROUPS.map((group) => (
        <div key={group.label} className="flex shrink-0 flex-col gap-1">
          {/* 狭い画面では、まとまりの名前を省いて横に並べる */}
          <p className="hidden px-3 text-dash-caption font-medium text-dash-text-secondary dash-md:block">
            {group.label}
          </p>
          <ul className="flex dash-md:flex-col">
            {group.items.map(({ href, label }) => {
              const current = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={current ? 'page' : undefined}
                    className={cn(
                      'block rounded-xl px-3 py-1.5 whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-dash-focus motion-reduce:transition-none',
                      current ? 'bg-dash-text/8 font-medium' : 'hover:bg-dash-text/5',
                    )}
                  >
                    {label}
                    {drafted.has(href) && (
                      <span className="ml-1.5 text-dash-caption text-dash-accent">
                        <span aria-hidden>●</span>
                        <span className="sr-only">直しかけあり</span>
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <Link
        href={routes.top}
        className="hidden rounded-xl px-3 py-2 text-dash-text-secondary dash-md:mt-auto dash-md:block hover:bg-dash-text/5 focus-visible:outline-2 focus-visible:outline-dash-focus"
      >
        サイトのトップへ
      </Link>
    </nav>
  );
};
