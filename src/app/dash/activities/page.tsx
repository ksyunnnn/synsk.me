import type { Metadata } from 'next';
import {
  FeaturedChangeBar,
  FeaturedSelection,
  FeaturedSwitch,
} from '@/features/activity/components/featured-selection';
import { FeaturedList } from '@/features/activity/components/featured-list';
import { sourceLabel } from '@/features/activity/domain/external-activity';
import { isOwnedSourceName } from '@/features/activity/domain/sources';
import {
  FEATURED_TARGET_TYPE_LABELS,
  featuredKey,
  matchesFeedRowFilter,
  parseFeedRowFilter,
  type FeedRow,
} from '@/features/activity/domain/featured';
import { reflectFeatured } from '@/features/activity/server/actions';
import { listFeedRows } from '@/features/activity/server/queries';
import { FilterMenu } from '@/shared/components/filter-menu';
import { SavedNotice } from '@/shared/components/saved-notice';
import {
  CollectionEmpty,
  CollectionTable,
  CollectionToolbar,
  withParam,
} from '@/shared/components/split-view';
import { firstParam } from '@/shared/domain/search-param';
import { TextLink } from '@/shared/components/text-link';
import { routes } from '@/shared/routes';

// 要求時のデータ（オーナーの確認と D1）を `<Suspense>` の外で読み、描画を終えてから
// 応答を返す（https://nextjs.org/docs/messages/blocking-prerender-dynamic）
export const instant = false;

export const metadata: Metadata = { title: 'activity | synsk.me' };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** 行の種類。取得元のある行は、取得元の名前で出す。取り込み方の違いは取得元で見せ、言葉で分けない */
const kindOf = (row: FeedRow) =>
  row.source !== null ? sourceLabel(row.source) : FEATURED_TARGET_TYPE_LABELS[row.type];

/** 取得元の絞り込みの値。取得元の無い行（実績・note）は種類で絞る */
const sourceKeyOf = (row: FeedRow) => row.source ?? row.type;

/**
 * feed の行から、トップに表示する行を切り替え、今回の変更を確かめて反映する画面（#418 の要件
 * R1〜R5、案 F）。左に feed の行を新しい順に並べ、右にトップに表示している行（反映済み）を常に出す。
 * 既存の Split view の右は「選んだ 1 件」だが、この画面は一覧全体の状態を決めるので、右に 2 つ目の
 * 一覧を置く。行の中身は編集しない（R5）
 */
const Page = async ({ searchParams }: Props) => {
  const raw = await searchParams;
  const params = {
    source: firstParam(raw.source),
    featured: firstParam(raw.featured),
    q: firstParam(raw.q),
    // 最後の反映の印（`reflectFeatured`）。絞り込みで移っても残し、今回の変更を消さない
    applied: firstParam(raw.applied),
  };
  const filter = parseFeedRowFilter(params);
  // オーナーでなければ、読む前に 403 になる
  const all = await listFeedRows();
  const rows = all.filter((row) => matchesFeedRowFilter(row, filter));
  const featured = all
    .filter((row) => row.isFeatured)
    .map((row) => ({
      key: featuredKey(row.type, row.uid),
      title: row.title,
      meta: `${kindOf(row)}・${row.date}`,
    }));
  const sources = [...new Set(all.map(sourceKeyOf))];
  const base = routes.dash.activities.list;
  const link = (changes: Record<string, string | null>) => withParam(base, params, changes);
  const back = new URLSearchParams(
    Object.entries(params).flatMap(([key, value]) => (value ? [[key, value]] : [])),
  ).toString();
  const reflected = firstParam(raw.reflected);
  const saved = firstParam(raw.saved);
  const deleted = firstParam(raw.deleted);

  const sourceName = (key: string) =>
    key === 'project' || key === 'note' || key === 'external_activity'
      ? FEATURED_TARGET_TYPE_LABELS[key]
      : sourceLabel(key);
  const conditions = [
    filter.source && sourceName(filter.source),
    filter.featured !== null &&
      (filter.featured ? 'トップに表示している行' : 'トップに表示していない行'),
    filter.query && `「${filter.query}」`,
  ].filter(Boolean);
  const summary = [`feed ${rows.length} 件`, ...conditions].join('・');

  return (
    // 反映したら、今回の変更を消す
    <FeaturedSelection
      key={params.applied ?? ''}
      featuredCount={featured.length}
      rows={all.map((row) => ({
        key: featuredKey(row.type, row.uid),
        title: row.title,
        meta: `${kindOf(row)}・${row.date}`,
        saved: row.isFeatured,
      }))}
    >
      <main className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(300px,380px)]">
        <div className="relative min-w-0 rounded-3xl bg-background pb-4">
          <CollectionToolbar
            title="activity"
            summary={summary}
            action={{ href: routes.dash.activities.new, label: 'activity を登録' }}
          />
          <div className="flex flex-wrap items-center gap-2 px-4 pb-3">
            {/* 検索は題で絞る。ほかの条件は残す */}
            <form action={base} role="search" className="flex">
              {Object.entries(params).map(([key, value]) =>
                key !== 'q' && value ? (
                  <input key={key} type="hidden" name={key} value={value} />
                ) : null,
              )}
              <input
                type="search"
                name="q"
                defaultValue={params.q ?? ''}
                placeholder="題で探す"
                aria-label="題で探す"
                className="w-44 rounded-full bg-foreground/6 px-3 py-1 text-small placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
              />
            </form>
            <FilterMenu
              label="取得元"
              options={[
                { label: 'すべて', href: link({ source: null }), current: filter.source === null },
                ...sources.map((source) => ({
                  label: sourceName(source),
                  href: link({ source }),
                  current: filter.source === source,
                })),
              ]}
            />
            <FilterMenu
              label="トップに表示"
              options={[
                {
                  label: 'すべて',
                  href: link({ featured: null }),
                  current: filter.featured === null,
                },
                {
                  label: '表示している行',
                  href: link({ featured: 'true' }),
                  current: filter.featured === true,
                },
                {
                  label: '表示していない行',
                  href: link({ featured: 'false' }),
                  current: filter.featured === false,
                },
              ]}
            />
          </div>
          {reflected !== undefined && (
            <SavedNotice flags={['reflected']} className="px-5 pb-2">
              {reflected} 件の変更を反映しました
            </SavedNotice>
          )}
          {saved === '1' && (
            <SavedNotice flags={['saved']} className="px-5 pb-2">
              保存しました
            </SavedNotice>
          )}
          {deleted === '1' && (
            <SavedNotice flags={['deleted']} className="px-5 pb-2">
              activity を削除しました
            </SavedNotice>
          )}
          {/* 狭い画面では、トップに表示している行を一覧の上に畳んで置く */}
          <details className="mx-4 mb-3 rounded-2xl bg-muted/60 px-4 py-2 lg:hidden">
            <summary className="cursor-pointer text-small font-medium">
              トップに表示している行 {featured.length} 件
            </summary>
            <FeaturedList rows={featured} />
          </details>
          {rows.length === 0 ? (
            <CollectionEmpty>
              {conditions.length > 0 ? '条件に合う行はありません' : '訪問者に見せる行はありません'}
            </CollectionEmpty>
          ) : (
            <CollectionTable
              rows={rows}
              rowKey={(row) => featuredKey(row.type, row.uid)}
              selectedKey={null}
              subtitle={(row) => (
                <>
                  {kindOf(row)}
                  <span className="md:hidden">・{row.date}</span>
                </>
              )}
              columns={[
                {
                  header: '題',
                  // 自分で登録した activity は、中身を既存の編集の画面で直す（R5）
                  cell: (row) =>
                    row.source !== null && isOwnedSourceName(row.source) ? (
                      <TextLink href={routes.dash.activities.row(row.uid)}>{row.title}</TextLink>
                    ) : (
                      row.title
                    ),
                },
                { header: '日付', cell: (row) => row.date, nowrap: true, muted: true, wide: true },
                {
                  header: 'トップに表示',
                  cell: (row) => (
                    <FeaturedSwitch
                      rowKey={featuredKey(row.type, row.uid)}
                      saved={row.isFeatured}
                      label={row.title}
                    />
                  ),
                  nowrap: true,
                },
              ]}
            />
          )}
          <FeaturedChangeBar action={reflectFeatured} back={back} />
        </div>
        <aside
          aria-labelledby="featured-heading"
          className="sticky top-4 hidden max-h-[calc(100dvh-2rem)] flex-col gap-2 overflow-y-auto rounded-3xl bg-background p-5 lg:flex"
        >
          <h2 id="featured-heading" className="font-semibold">
            トップに表示している行
            <span className="ml-2 text-small font-normal text-muted-foreground">
              {featured.length} 件
            </span>
          </h2>
          <p className="text-caption text-muted-foreground">
            反映済みの行です。切り替えただけでは変わりません
          </p>
          <FeaturedList rows={featured} />
        </aside>
      </main>
    </FeaturedSelection>
  );
};

export default Page;
