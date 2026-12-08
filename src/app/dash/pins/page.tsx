import type { Metadata } from 'next';
import {
  PinReflectForm,
  PinSelection,
  PinSwitch,
} from '@/features/activity/components/pin-selection';
import {
  PIN_TARGET_TYPES,
  PIN_TARGET_TYPE_LABELS,
  parsePinListFilter,
  pinKey,
  type PinCandidate,
} from '@/features/activity/domain/pin';
import { isOwnedSourceName } from '@/features/activity/domain/sources';
import { reflectPins } from '@/features/activity/server/actions';
import { listPinCandidates } from '@/features/activity/server/queries';
import { DetailFacts } from '@/shared/components/detail-facts';
import { FilterMenu } from '@/shared/components/filter-menu';
import { SavedNotice } from '@/shared/components/saved-notice';
import {
  CollectionEmpty,
  CollectionTable,
  CollectionToolbar,
  DetailBody,
  SplitView,
  withParam,
} from '@/shared/components/split-view';
import { TextLink } from '@/shared/components/text-link';
import { firstParam } from '@/shared/domain/search-param';
import { routes } from '@/shared/routes';
import { ProjectDetail } from '@/app/dash/projects/_detail';

// 要求時のデータ（オーナーの確認と D1）を `<Suspense>` の外で読み、描画を終えてから
// 応答を返す（https://nextjs.org/docs/messages/blocking-prerender-dynamic）
export const instant = false;

export const metadata: Metadata = { title: 'ピン留め | synsk.me' };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** 行の種類と取得元。外部の activity は取得元の名前で出す */
const kindOf = (row: PinCandidate) =>
  row.type === 'external_activity' && row.source !== null
    ? row.source
    : PIN_TARGET_TYPE_LABELS[row.type];

/** 編集の画面。一覧を取る取得元の外部の activity は、編集の画面をまだ持たない */
const editHrefOf = (row: PinCandidate) =>
  row.type === 'project'
    ? routes.dash.projects.selected(row.uid)
    : row.type === 'note'
      ? routes.dash.notes.row(row.uid)
      : row.source !== null && isOwnedSourceName(row.source)
        ? routes.dash.activities.row(row.uid)
        : null;

/**
 * ピン留めの Split view（#418 の明文化）。左に訪問者に見せる一覧と同じ行を新しい順に並べて見比べ、
 * 右に選んだ 1 行の中身を出す。Switch で選び、ツールバーの「反映する」でまとめて保存する
 */
const Page = async ({ searchParams }: Props) => {
  const raw = await searchParams;
  const params = {
    type: firstParam(raw.type),
    source: firstParam(raw.source),
    pinned: firstParam(raw.pinned),
    q: firstParam(raw.q),
    selected: firstParam(raw.selected),
  };
  const filter = parsePinListFilter(params);
  // オーナーでなければ、読む前に 403 になる
  const candidates = await listPinCandidates();
  const sources = [
    ...new Set(candidates.flatMap((row) => (row.source === null ? [] : [row.source]))),
  ].sort();
  const rows = candidates.filter(
    (row) =>
      (filter.type === null || row.type === filter.type) &&
      (filter.source === null || row.source === filter.source) &&
      (filter.pinned === null || row.isPinned === filter.pinned) &&
      (filter.query === null ||
        row.title.toLowerCase().includes(filter.query.toLowerCase())),
  );
  const pinnedCount = candidates.filter((row) => row.isPinned).length;
  const base = routes.dash.pins;
  const link = (changes: Record<string, string | null>) => withParam(base, params, changes);
  const selectedKey = params.selected ?? null;
  const selected = candidates.find((row) => pinKey(row.type, row.uid) === selectedKey) ?? null;
  const back = new URLSearchParams(
    Object.entries(params).flatMap(([key, value]) => (value ? [[key, value]] : [])),
  ).toString();

  const conditions = [
    filter.type && PIN_TARGET_TYPE_LABELS[filter.type],
    filter.source,
    filter.pinned !== null && (filter.pinned ? 'ピン留めしたもの' : 'ピン留めしていないもの'),
    filter.query && `「${filter.query}」`,
  ].filter(Boolean);
  const summary = [`${rows.length} 件`, ...conditions, `ピン留め ${pinnedCount} 件`].join('・');
  const reflected = firstParam(raw.reflected);

  const collection = (
    <>
      <CollectionToolbar title="ピン留め" summary={summary}>
        <PinReflectForm action={reflectPins} back={back} />
      </CollectionToolbar>
      <div className="flex flex-wrap items-center gap-2 px-4 pb-3">
        {/* 検索は題で絞る。ほかの条件と選んだ 1 行は残す */}
        <form action={base} role="search" className="flex">
          {Object.entries(params).map(([key, value]) =>
            key !== 'q' && value ? <input key={key} type="hidden" name={key} value={value} /> : null,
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
          label="種類"
          options={[
            { label: 'すべて', href: link({ type: null }), current: filter.type === null },
            ...PIN_TARGET_TYPES.map((type) => ({
              label: PIN_TARGET_TYPE_LABELS[type],
              href: link({ type }),
              current: filter.type === type,
            })),
          ]}
        />
        <FilterMenu
          label="取得元"
          options={[
            { label: 'すべて', href: link({ source: null }), current: filter.source === null },
            ...sources.map((source) => ({
              label: source,
              href: link({ source }),
              current: filter.source === source,
            })),
          ]}
        />
        <FilterMenu
          label="ピン留め"
          options={[
            { label: 'すべて', href: link({ pinned: null }), current: filter.pinned === null },
            {
              label: 'ピン留めしたもの',
              href: link({ pinned: 'true' }),
              current: filter.pinned === true,
            },
            {
              label: 'ピン留めしていないもの',
              href: link({ pinned: 'false' }),
              current: filter.pinned === false,
            },
          ]}
        />
      </div>
      {reflected !== undefined && (
        <SavedNotice flags={['reflected']} className="px-5 pb-2">
          {reflected} 件のピン留めを反映しました
        </SavedNotice>
      )}
      {rows.length === 0 ? (
        <CollectionEmpty>
          {conditions.length > 0 ? '条件に合う行はありません' : '訪問者に見せる行はありません'}
        </CollectionEmpty>
      ) : (
        <CollectionTable
          rows={rows}
          rowKey={(row) => pinKey(row.type, row.uid)}
          rowHref={(row) => link({ selected: pinKey(row.type, row.uid) })}
          selectedKey={selectedKey}
          subtitle={(row) => (
            <>
              {kindOf(row)}
              <span className="md:hidden">・{row.date}</span>
            </>
          )}
          columns={[
            { header: '題', cell: (row) => row.title },
            { header: '日付', cell: (row) => row.date, nowrap: true, muted: true, wide: true },
            {
              header: 'ピン留め',
              cell: (row) => (
                <PinSwitch
                  pinKey={pinKey(row.type, row.uid)}
                  saved={row.isPinned}
                  label={row.title}
                />
              ),
              nowrap: true,
            },
          ]}
        />
      )}
    </>
  );

  return (
    // 保存した値が変わったら、反映していない選択を消す
    <PinSelection key={candidates.map((row) => (row.isPinned ? '1' : '0')).join('')}>
      <SplitView
        collection={collection}
        selected={selected !== null}
        closeHref={link({ selected: null })}
        detailLabel="選んだ行"
        detail={
          selected &&
          (selected.type === 'project' ? (
            <ProjectDetail uid={selected.uid} flags={{}} />
          ) : (
            <DetailBody
              title={selected.title}
              form={
                <DetailFacts
                  facts={[
                    { label: '種類', value: kindOf(selected) },
                    { label: '日付', value: selected.date },
                    { label: 'ピン留め', value: selected.isPinned ? 'している' : 'していない' },
                  ]}
                />
              }
              relations={
                <ul className="flex flex-col gap-2 text-small">
                  {selected.url && (
                    <li>
                      <TextLink href={selected.url}>取得元のページを開く</TextLink>
                    </li>
                  )}
                  {editHrefOf(selected) && (
                    <li>
                      <TextLink href={editHrefOf(selected) ?? ''}>編集の画面を開く</TextLink>
                    </li>
                  )}
                </ul>
              }
            />
          ))
        }
      />
    </PinSelection>
  );
};

export default Page;
