import Link from 'next/link';
import type { ReactNode } from 'react';

/** 管理画面の入口（`/dash`）の部品。まとまりと、その中の 1 つの入口 */

export const DashTile = ({ href, label, note }: { href: string; label: string; note?: string }) => (
  <li>
    <Link
      href={href}
      className="flex h-full flex-col gap-1 rounded-2xl bg-dash-surface-secondary/60 px-4 py-3 transition-colors hover:bg-dash-surface-secondary focus-visible:outline-2 focus-visible:outline-dash-focus motion-reduce:transition-none"
    >
      <span className="font-medium">{label}</span>
      {note && <span className="text-dash-small text-dash-text-secondary">{note}</span>}
    </Link>
  </li>
);

export const DashGroup = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="flex flex-col gap-3 rounded-3xl bg-dash-surface p-6">
    <h2 className="text-dash-caption text-dash-text-secondary">{title}</h2>
    <ul className="grid gap-2 dash-sm:grid-cols-2 dash-xl:grid-cols-3">{children}</ul>
  </section>
);
