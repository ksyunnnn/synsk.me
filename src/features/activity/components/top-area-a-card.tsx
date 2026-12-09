import type { FeedItem } from '@/features/activity/domain/feed';
import { imageOf, linkOf, notesOf, titleOf } from '@/features/activity/components/top-card';

/**
 * トップの A エリアの枠ごとの組み方（刷り込み v9 の A-02〜A-06 の値）。v9 と違えたのは、A-02 の題を
 * 1 行に固定せず折り返すことだけ
 */
export type AreaAVariant = 'A-02' | 'A-03' | 'A-04' | 'A-05' | 'A-06';

const PRINT = 'max-w-none grayscale contrast-125 brightness-[1.04] mix-blend-multiply';
const VERTICAL = '[writing-mode:vertical-rl] [text-orientation:mixed]';
const NOTE = 'text-[12px] leading-[1.5] text-[var(--soft-carbon)]';

export const TopAreaACard = ({ variant, item }: { variant: AreaAVariant; item: FeedItem }) => {
  const link = linkOf(item);
  const image = imageOf(item);
  const title = titleOf(item);
  const [kind, date] = notesOf(item);

  const body = (() => {
    switch (variant) {
      case 'A-02':
        return (
          <>
            <span className="absolute top-0 left-0 w-[420px] text-[28px] leading-[1.3]">{title}</span>
            {item.type === 'note' && item.description !== null && (
              <span className={`absolute right-0 bottom-0 w-[196px] ${NOTE} leading-[1.7]`}>
                {item.description}
              </span>
            )}
            <span className={`absolute top-0 right-0 ${NOTE} ${VERTICAL}`}>
              {kind}　{date}
            </span>
          </>
        );
      case 'A-03':
        return (
          <>
            {image !== null && (
              <span className="absolute top-0 left-0 h-[640px] w-[140px] overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element -- 外部の取得元の画像も同じ要素で出すため */}
                <img
                  src={image}
                  alt=""
                  className={`absolute top-[250px] left-[-250px] h-[140px] w-[640px] rotate-90 object-cover ${PRINT}`}
                />
              </span>
            )}
            <span className={`absolute top-0 right-0 text-[18px] leading-[1.8] ${VERTICAL}`}>
              {title}
            </span>
            <span className={`absolute right-[40px] bottom-0 ${NOTE} ${VERTICAL}`}>
              {kind}　{date}
            </span>
          </>
        );
      case 'A-04':
        return (
          <span className="absolute inset-0 bg-[var(--carbon-ink)]">
            {image !== null && (
              // eslint-disable-next-line @next/next/no-img-element -- 外部の取得元の画像も同じ要素で出すため
              <img
                src={image}
                alt=""
                className="absolute top-[57px] left-[-58px] h-[225px] w-[340px] max-w-none rotate-90 object-cover opacity-85 mix-blend-screen grayscale contrast-125 brightness-[1.04]"
              />
            )}
            <span className="absolute bottom-[14px] left-[14px] w-[190px] text-[14px] leading-[1.6] text-[var(--mineral-dust)]">
              {title}
            </span>
            <span className="absolute top-[14px] left-[14px] text-[12px] leading-[1.5] text-[var(--pressed-dust)]">
              {kind}
              <br />
              {date}
            </span>
          </span>
        );
      case 'A-05':
        return (
          <>
            <span className="absolute top-0 left-0 w-[225px] text-[24px] leading-[1.4]">{title}</span>
            {image !== null && (
              // eslint-disable-next-line @next/next/no-img-element -- 外部の取得元の画像も同じ要素で出すため
              <img
                src={image}
                alt=""
                className={`absolute right-[-40px] bottom-[-40px] h-[200px] w-[200px] object-cover ${PRINT}`}
              />
            )}
            <span className={`absolute bottom-0 left-0 ${NOTE}`}>
              {kind}
              <br />
              {date}
            </span>
          </>
        );
      case 'A-06':
        return (
          <>
            {image !== null && (
              // eslint-disable-next-line @next/next/no-img-element -- 外部の取得元の画像も同じ要素で出すため
              <img
                src={image}
                alt=""
                className={`absolute top-0 right-0 h-[210px] w-[185px] object-cover ${PRINT}`}
              />
            )}
            <span className={`absolute top-0 left-0 text-[24px] leading-[1.4] ${VERTICAL}`}>
              {title}
            </span>
            <span className={`absolute right-0 bottom-0 text-right ${NOTE}`}>
              {kind}
              <br />
              {date}
            </span>
          </>
        );
    }
  })();

  const className =
    'absolute inset-0 block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--deep-petrol)]';
  if (link === null) return <div className={className}>{body}</div>;
  return (
    <a
      href={link.href}
      {...(link.isExternal && { target: '_blank', rel: 'noopener noreferrer' })}
      className={className}
    >
      {body}
    </a>
  );
};
