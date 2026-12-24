import Link from 'next/link';
import type { ReactNode } from 'react';
import { CollectionPaneToggle, SplitPanes } from '@/shared/components/dash-panes';
import { DetailSheet } from '@/shared/components/detail-sheet';
import { DraftMark } from '@/shared/components/drafts';
import { TextLink } from '@/shared/components/text-link';
import { cn } from '@/lib/utils';
import type { Period } from '@/shared/domain/period';

/**
 * 管理画面の Split view（HIG Split views、#366 の明文化の「3. アクションとインタラクション」）。
 * 左にオブジェクトのコレクション、右に選んだ 1 件のシングルを置く。選ぶと右が切り替わる。
 * 表と本文は不透明な面にし、ガラスはツールバーとシートにだけ使う
 */
export const SplitView = ({
  collection,
  detail,
  detailLabel,
  selected,
  closeHref,
  empty = '一覧から 1 件を選ぶと、ここに出ます',
}: {
  collection: ReactNode;
  /**
   * 選んだ 1 件のシングル。編集のフォームは `useDetailForm` を使い、保存のボタンをペインの上の行に
   * 任せる
   */
  detail: ReactNode;
  detailLabel: string;
  /** 選んだ 1 件があるか */
  selected: boolean;
  closeHref: string;
  empty?: string;
}) => (
  <SplitPanes
    collection={
      <div className="relative min-w-0 rounded-3xl bg-dash-surface pb-4">{collection}</div>
    }
    detail={
      <DetailSheet open={selected} closeHref={closeHref} label={detailLabel}>
        {selected ? detail : <p className="py-12 text-center text-dash-text-secondary">{empty}</p>}
      </DetailSheet>
    }
  />
);

/**
 * コレクションのツールバー。先頭に題と件数、末尾に主な操作を 1 つ置く。区画は 3 つまで
 * （HIG Toolbars）
 */
export const CollectionToolbar = ({
  title,
  headingLevel = 1,
  titleHidden = false,
  summary,
  children,
  action,
}: {
  title: string;
  /** 題の見出しの段。ほかの画面の中の区画（職務経歴書の中身など）では 2 にする */
  headingLevel?: 1 | 2;
  /** 題を画面に出さず、読み上げにだけ残す。タブなどで同じ名前がすでに見えている区画で使う */
  titleHidden?: boolean;
  /** 件数と、選んでいる条件。変わったら読み上げる */
  summary: string;
  /** 見せ方の切り替えや絞り込み。中ほどに置く */
  children?: ReactNode;
  action?: { href: string; label: string };
}) => (
  <div className="glass sticky top-4 z-10 m-2 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[28px] py-1.5 pr-1.5 pl-5">
    <CollectionPaneToggle />
    {headingLevel === 1 ? (
      <h1 className={titleHidden ? 'sr-only' : 'font-semibold'}>{title}</h1>
    ) : (
      <h2 className={titleHidden ? 'sr-only' : 'font-semibold'}>{title}</h2>
    )}
    <p aria-live="polite" className="text-dash-small text-dash-text-secondary">
      {summary}
    </p>
    <div className="ml-auto flex flex-wrap items-center gap-2">
      {children}
      {action && (
        <Link
          href={action.href}
          className="rounded-full bg-dash-accent px-4 py-1.5 text-dash-small font-medium text-dash-on-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dash-focus"
        >
          {action.label}
        </Link>
      )}
    </div>
  </div>
);

/** 見せ方の切り替えの見た目。URL で切り替える `ViewSwitch` と、画面を移らずに切り替える部品が使う */
export const VIEW_SWITCH = 'flex rounded-full bg-dash-text/6 p-0.5 text-dash-small';
export const viewSwitchItem = (current: boolean) =>
  cn(
    'rounded-full px-3 py-1 focus-visible:outline-2 focus-visible:outline-dash-focus',
    current ? 'bg-dash-surface font-medium shadow-sm' : 'text-dash-text-secondary',
  );

/**
 * 見せ方の切り替え（HIG Segmented controls: ツールバーでは Segmented control で切り替える）。
 * 切り替えは URL で持ち、選んだ 1 件と条件を保ったまま移る
 */
export const ViewSwitch = ({
  options,
}: {
  options: { href: string; label: string; current: boolean }[];
}) => (
  <nav aria-label="見せ方" className={VIEW_SWITCH}>
    {options.map((option) => (
      <Link
        key={option.label}
        href={option.href}
        scroll={false}
        aria-current={option.current ? 'page' : undefined}
        className={viewSwitchItem(option.current)}
      >
        {option.label}
      </Link>
    ))}
  </nav>
);

export type CollectionColumn<Row> = {
  header: string;
  cell: (row: Row) => ReactNode;
  /** 折り返さない列 */
  nowrap?: boolean;
  /** 薄い文字で出す列 */
  muted?: boolean;
  /** 狭い画面では出さない列。題と期間だけで選べるようにする */
  wide?: boolean;
};

/**
 * コレクションの表。1 列めがシングルへのリンクで、行全体を押せる（`rowHref` が無ければ押せない）。選んだ行の強調を保つ
 * （HIG Split views）。直しかけがある行には印を出す。`groups` を渡すと、まとまりごとに見出しの行を
 * 置く（HIG Lists and tables）
 */
export const CollectionTable = <Row,>({
  rows,
  groups,
  columns,
  rowKey,
  rowHref,
  selectedKey,
  draftKey,
  emphasized,
  subtitle,
}: {
  columns: [CollectionColumn<Row>, ...CollectionColumn<Row>[]];
  rowKey: (row: Row) => string;
  /** 行が開くシングル。無ければ行は押せない（シングルを持たない一覧） */
  rowHref?: (row: Row) => string;
  selectedKey: string | null;
  /** 直しかけを見分ける鍵。無ければ印を出さない */
  draftKey?: (row: Row) => string;
  /** 目立たせる行（絞り込みのスキルを持つ実績など）。無ければ目立たせない */
  emphasized?: (row: Row) => boolean;
  /** 1 列めの下に添える属性。列を減らし、題を読める幅に保つ。null なら何も添えない */
  subtitle?: (row: Row) => ReactNode;
} & (
  | { rows: Row[]; groups?: never }
  | {
      rows?: never;
      /** 見出しを付けて並べるまとまり。空のまとまりは渡さない */
      groups: { key: string; label: string; rows: Row[] }[];
    }
)) => {
  const [first, ...rest] = columns;
  const sections = groups ?? [{ key: '', label: null, rows: rows ?? [] }];
  const renderRow = (row: Row) => {
    const key = rowKey(row);
    const selected = key === selectedKey;
    const dimmed = emphasized !== undefined && !emphasized(row);
    const sub = subtitle?.(row);
    return (
      <tr
        key={key}
        className={cn(
          'relative border-t border-dash-separator/60',
          selected ? 'bg-dash-accent/12' : rowHref && 'hover:bg-dash-surface-secondary/70',
          dimmed && !selected && 'opacity-45',
        )}
      >
        <td className="px-3 py-2.5">
          {rowHref ? (
            <Link
              href={rowHref(row)}
              scroll={false}
              aria-current={selected ? 'true' : undefined}
              className="font-medium after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-dash-focus"
            >
              {first.cell(row)}
            </Link>
          ) : (
            <span className="font-medium">{first.cell(row)}</span>
          )}
          {draftKey && (
            <span className="ml-2">
              <DraftMark draftKey={draftKey(row)} />
            </span>
          )}
          {sub != null && (
            <span className="mt-0.5 block text-dash-caption text-dash-text-secondary">{sub}</span>
          )}
        </td>
        {rest.map((column) => (
          <td
            key={column.header}
            className={cn(
              'px-3 py-2.5',
              column.nowrap && 'whitespace-nowrap tabular-nums',
              column.muted && 'text-dash-text-secondary',
              column.wide && 'hidden dash-md:table-cell',
            )}
          >
            {column.cell(row)}
          </td>
        ))}
      </tr>
    );
  };
  return (
    <div className="overflow-x-auto px-2">
      <table className="w-full border-collapse text-dash-small">
        <thead className="text-left text-dash-caption text-dash-text-secondary">
          <tr>
            {columns.map((column) => (
              <th
                key={column.header}
                scope="col"
                className={cn(
                  'px-3 py-2 font-medium',
                  column.nowrap && 'whitespace-nowrap',
                  column.wide && 'hidden dash-md:table-cell',
                )}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        {sections.map((section) => (
          <tbody key={section.key}>
            {section.label !== null && (
              <tr>
                <th
                  scope="rowgroup"
                  colSpan={columns.length}
                  className="px-3 pt-5 pb-1.5 text-left text-dash-caption font-medium text-dash-text-secondary"
                >
                  {section.label}
                </th>
              </tr>
            )}
            {section.rows.map(renderRow)}
          </tbody>
        ))}
      </table>
    </div>
  );
};

/** 表の期間。始まりと終わりを 2 行に分け、題の列の幅を空ける。続いているものは「継続中」 */
export const PeriodLines = ({ period }: { period: Period }) => (
  <>
    <span className="block">{period.startedOn} 〜</span>
    <span className="block">{period.endedOn ?? '継続中'}</span>
  </>
);

/** 一覧が空のときの文 */
export const CollectionEmpty = ({ children }: { children: ReactNode }) => (
  <p className="px-5 py-8 text-dash-text-secondary">{children}</p>
);

/** シングルの中の、入力の後に置く区画。見出しの id は、区画の中の入力が名前に使う */
export type DetailSection = { heading: string; headingId?: string; content: ReactNode };

const DetailSectionBlock = ({ heading, headingId, content }: DetailSection) => (
  <section className="flex flex-col gap-4 border-t border-dash-separator pt-6">
    <h3 id={headingId} className="text-dash-caption text-dash-text-secondary">
      {heading}
    </h3>
    {content}
  </section>
);

/**
 * シングルの並び。題 → 知らせ → 入力 → つながり → 固有の区画 → 削除への導線の順に置き、どの
 * 画面でも同じ順にする。題は本文の大きさの 2 行までにし、すぐ下の入力を押し下げない。計算で決まる
 * 関係は入力の後に置く（HIG Layout の「Order content by relative importance」）
 */
export const DetailBody = ({
  title,
  draftKey,
  notice,
  form,
  relations,
  sections = [],
  deletion,
}: {
  title: ReactNode;
  /** 直しかけを見分ける鍵。題の上に印を出す */
  draftKey?: string;
  /** 保存の後の知らせ */
  notice?: ReactNode;
  form: ReactNode;
  /** 計算で決まる関係。表示だけで、ここでは直さない。無ければ「つながり」の区画を出さない */
  relations?: ReactNode;
  /** 画像など、画面に固有の区画 */
  sections?: DetailSection[];
  /** 削除の画面への導線。消せないときは渡さない */
  deletion?: { href: string; label: string };
}) => (
  <div className="flex flex-col gap-6">
    <header className="flex flex-col gap-2 pb-2">
      {draftKey && <DraftMark draftKey={draftKey} />}
      <h2 className="line-clamp-2 font-semibold">{title}</h2>
    </header>
    {notice}
    {form}
    {relations && <DetailSectionBlock heading="つながり" content={relations} />}
    {sections.map((section) => (
      <DetailSectionBlock key={section.heading} {...section} />
    ))}
    {deletion && (
      <p className="border-t border-dash-separator pt-6 text-dash-small">
        <TextLink href={deletion.href}>{deletion.label}</TextLink>
      </p>
    )}
  </div>
);

/** URL の検索の値に、1 つの値を足した（null なら外した）経路 */
export const withParam = (
  base: string,
  params: Record<string, string | null | undefined>,
  changes: Record<string, string | null>,
) => {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...params, ...changes })) {
    if (value) query.set(key, value);
  }
  return query.size === 0 ? base : `${base}?${query}`;
};
