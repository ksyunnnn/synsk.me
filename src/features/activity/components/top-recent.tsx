import { Fragment } from 'react';
import { withMonoEmoji } from '@/features/activity/components/top-card-parts';
import { activityPhraseOf } from '@/features/activity/domain/activity-phrase';
import type { FeedItem } from '@/features/activity/domain/feed';
import { linkOf, titleOf } from '@/features/activity/domain/top-card-view';

/**
 * トップの直近のアクティビティ一覧（#410 の刷り込み v15 の一覧、
 * https://github.com/ksyunnnn/synsk.me/issues/410#issuecomment-7550739771 ）。1 段落に流し、両端を揃える。
 * 題の前後の言葉は activity-phrase.ts が持つ
 */

const TITLE =
  'text-recent-title tracking-normal text-text underline decoration-separator decoration-1 underline-offset-4';
/** 実績の題を囲む罫。行をまたぐときは行ごとに囲む */
const BOX =
  'border border-text px-[5px] py-[1px] [box-decoration-break:clone] [-webkit-box-decoration-break:clone]';
const PHRASE = 'mx-[2px] text-recent-phrase text-text-secondary';
/** 上下の印：中央に、24px の短い罫を文字から 18px 離して置く */
const MARKS =
  'before:absolute before:-top-[18px] before:left-[calc(50%-12px)] before:h-px before:w-[24px] before:bg-separator after:absolute after:-bottom-[18px] after:left-[calc(50%-12px)] after:h-px after:w-[24px] after:bg-separator';

export const TopRecent = ({ items, hasMore }: { items: FeedItem[]; hasMore: boolean }) => (
  <section
    aria-label="直近のアクティビティ"
    className={`relative text-justify font-recent text-recent ${MARKS}`}
  >
    {items.map((item, index) => {
      const link = linkOf(item);
      const [before, after] = activityPhraseOf(item);
      const title = withMonoEmoji(titleOf(item));
      const titleClass = `${TITLE} ${item.type === 'project' ? BOX : ''}`;
      return (
        <Fragment key={index}>
          {index > 0 && <span className="mx-[4px] text-separator">／</span>}
          <span>
            {before !== '' && <span className={PHRASE}>{before}</span>}
            {link === null ? (
              <span className={titleClass}>{title}</span>
            ) : (
              <a
                href={link.href}
                {...(link.isExternal && { target: '_blank', rel: 'noopener noreferrer' })}
                className={`${titleClass} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus`}
              >
                {title}
              </a>
            )}
            <span className={PHRASE}>{after}</span>
          </span>
        </Fragment>
      );
    })}
    {/* 行き先の一覧のページが無いため、リンクにしない */}
    {hasMore && (
      <span className="ml-[4px] text-[12px] whitespace-nowrap text-text-secondary">
        … もっと見る
      </span>
    )}
  </section>
);
