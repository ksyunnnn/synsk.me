import { Fragment, type ReactNode } from 'react';
import { linkOf, titleOf } from '@/features/activity/components/top-card';
import { sourceLabel } from '@/features/activity/domain/external-activity';
import type { FeedItem } from '@/features/activity/domain/feed';
import { notoSerifJp } from '@/lib/fonts';

/**
 * トップの直近のアクティビティ一覧（#410 の刷り込み v15 の一覧、
 * https://github.com/ksyunnnn/synsk.me/issues/410#issuecomment-7550739771 ）。1 段落に流し、両端を揃える。
 * 前後の言葉は v15 の言い回しのまま（文言は決まっていない）
 */

/** 題の前後の言葉。v15 の「noteに … を公開しました」の形 */
const phraseOf = (item: FeedItem): [string, string] | null => {
  switch (item.type) {
    case 'project':
      return ['実績に', 'を追加しました'];
    case 'note':
      return ['noteに', 'を公開しました'];
    case 'external_activity':
      return [
        `${sourceLabel(item.source)}に`,
        item.source === 'github' ? 'リポジトリを公開しました' : 'を公開しました',
      ];
    case 'career':
    case 'life_event':
      return null;
  }
};

/** 絵文字だけを白黒にする（v15 の `.emo`） */
const withMonoEmoji = (text: string): ReactNode =>
  text.split(/(\p{Extended_Pictographic}️?)/u).map((part, index) =>
    /\p{Extended_Pictographic}/u.test(part) ? (
      <span key={index} className="grayscale-100 contrast-[1.2]">
        {part}
      </span>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    ),
  );

const TITLE =
  'font-semibold tracking-normal text-[var(--carbon-ink)] underline decoration-[var(--tool-grey)] decoration-1 underline-offset-4';
/** 実績の題を囲む罫。行をまたぐときは行ごとに囲む */
const BOX =
  'border border-[var(--carbon-ink)] px-[5px] py-[1px] [box-decoration-break:clone] [-webkit-box-decoration-break:clone]';
const PHRASE = 'mx-[2px] text-[11px] font-normal text-[var(--soft-carbon)]';
/** 上下の印：中央に、24px の短い罫を文字から 18px 離して置く */
const MARKS =
  'before:absolute before:-top-[18px] before:left-[calc(50%-12px)] before:h-px before:w-[24px] before:bg-[var(--tool-grey)] after:absolute after:-bottom-[18px] after:left-[calc(50%-12px)] after:h-px after:w-[24px] after:bg-[var(--tool-grey)]';

export const TopActivityList = ({ items, hasMore }: { items: FeedItem[]; hasMore: boolean }) => (
  <section
    aria-label="直近のアクティビティ"
    className={`${notoSerifJp.className} relative text-justify text-[13px] leading-[1.9] ${MARKS}`}
  >
    {items.map((item, index) => {
      const link = linkOf(item);
      const phrase = phraseOf(item);
      const title = withMonoEmoji(titleOf(item));
      const titleClass = `${TITLE} ${item.type === 'project' ? BOX : ''}`;
      return (
        <Fragment key={index}>
          {index > 0 && <span className="mx-[4px] text-[var(--tool-grey)]">／</span>}
          <span>
            {phrase !== null && <span className={PHRASE}>{phrase[0]}</span>}
            {link === null ? (
              <span className={titleClass}>{title}</span>
            ) : (
              <a
                href={link.href}
                {...(link.isExternal && { target: '_blank', rel: 'noopener noreferrer' })}
                className={`${titleClass} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--deep-petrol)]`}
              >
                {title}
              </a>
            )}
            {phrase !== null && <span className={PHRASE}>{phrase[1]}</span>}
          </span>
        </Fragment>
      );
    })}
    {/* 行き先の一覧のページが無いため、リンクにしない */}
    {hasMore && (
      <span className="ml-[4px] text-[12px] whitespace-nowrap text-[var(--soft-carbon)]">
        … もっと見る
      </span>
    )}
  </section>
);
