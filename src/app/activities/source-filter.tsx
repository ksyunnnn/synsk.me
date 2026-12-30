import { GLASSES, GLASSES_VIEW_BOX } from '@/app/_top/glasses';
import { SourceIcon } from '@/features/activity/components/source-icon';
import { visitorSourceLabel } from '@/features/activity/domain/external-activity';
import type { FeedItem } from '@/features/activity/domain/feed';
import { type ExternalSourceName, isExternalSourceName } from '@/features/activity/domain/sources';

/** このサイトに置いてあるもの（実績・職歴・note・life event）の取得元 */
const OWN_SOURCE = 'synsk.me';
type FilterSource = ExternalSourceName | typeof OWN_SOURCE;

/** 1 件の取得元。表に無い取得元は、絞り込みの対象にしない */
export const filterSourceOf = (item: FeedItem): FilterSource | undefined => {
  if (item.type !== 'external_activity') return OWN_SOURCE;
  return isExternalSourceName(item.source) ? item.source : undefined;
};

/** 一覧に出ている取得元。このサイトを先頭に、あとは件数の多い順 */
const sourcesIn = (items: FeedItem[]): FilterSource[] => {
  const counts = new Map<FilterSource, number>();
  for (const item of items) {
    const source = filterSourceOf(item);
    if (source !== undefined) counts.set(source, (counts.get(source) ?? 0) + 1);
  }
  if (counts.has(OWN_SOURCE)) counts.set(OWN_SOURCE, Infinity);
  return [...counts].sort(([, a], [, b]) => b - a).map(([source]) => source);
};

/**
 * 選んだ取得元の文だけを、元の位置に残す規則。選ばれなかった文を透かす規則は activities.css にある。
 * 取得元の名前を CSS に写さないよう、ここで作る
 */
const keepRule = (source: FilterSource) =>
  `.activities:has(.source-filter [value="${source}"]:checked) .activities-fade[data-source="${source}"]{visibility:visible;opacity:1;filter:none;transition-duration:500ms;transition-timing-function:cubic-bezier(0.2,0.7,0.2,1)}`;

/**
 * 取得元で絞り込むアイコンの列。いくつでも選べて、何も選ばなければすべて出る。絞り込みは CSS の `:has()`
 * だけで行うので、JavaScript が無くても動く
 */
export const SourceFilter = ({ items }: { items: FeedItem[] }) => {
  const sources = sourcesIn(items);
  return (
    <div className="source-filter-column">
      <fieldset className="source-filter">
        <legend className="sr-only">取得元で絞り込む</legend>
        <style>{sources.map(keepRule).join('')}</style>
        {sources.map((source) => (
          <label key={source} title={visitorSourceLabel(source)}>
            <input type="checkbox" value={source} className="sr-only" />
            {source === OWN_SOURCE ? (
              <svg width={18} viewBox={GLASSES_VIEW_BOX} aria-hidden>
                <path fill="currentColor" d={GLASSES} />
              </svg>
            ) : (
              <SourceIcon source={source} size={15} />
            )}
            <span className="sr-only">{visitorSourceLabel(source)}</span>
          </label>
        ))}
      </fieldset>
    </div>
  );
};
