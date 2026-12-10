import { Fragment, type ReactNode } from 'react';
import { imageOf, linkOf, notesOf, titleOf } from '@/features/activity/components/top-card';
import type { FeedItem } from '@/features/activity/domain/feed';
import { sourceSans } from '@/lib/fonts';

/**
 * トップのカード。承認したカードの型のカタログ（#410、
 * https://claude.ai/artifact/DRjLaPyqtPGK1J8P5YrLQd#artboard-Catalog ）の指定をそのまま写す。
 * 型を足すときは、カタログの値で足す
 */
export type CatalogVariant = 'B-02' | 'C-01' | 'F-01' | 'G-03';

/** 型ごとの高さ（px）。F-01 は中身に合わせるので無い */
export const CATALOG_HEIGHTS: Partial<Record<CatalogVariant, number>> = {
  'B-02': 640,
  'C-01': 340,
  'G-03': 330,
};

/** 取得元のアイコン（カタログの G-03。各サービスの形を黒・21px） */
const SOURCE_ICONS: Record<string, { label: string; viewBox: string; path: string }> = {
  spotify: {
    label: 'Spotify',
    viewBox: '0 0 236.05 225.25',
    path: 'm122.37,3.31C61.99.91,11.1,47.91,8.71,108.29c-2.4,60.38,44.61,111.26,104.98,113.66,60.38,2.4,111.26-44.6,113.66-104.98C229.74,56.59,182.74,5.7,122.37,3.31Zm46.18,160.28c-1.36,2.4-4.01,3.6-6.59,3.24-.79-.11-1.58-.37-2.32-.79-14.46-8.23-30.22-13.59-46.84-15.93-16.62-2.34-33.25-1.53-49.42,2.4-3.51.85-7.04-1.3-7.89-4.81-.85-3.51,1.3-7.04,4.81-7.89,17.78-4.32,36.06-5.21,54.32-2.64,18.26,2.57,35.58,8.46,51.49,17.51,3.13,1.79,4.23,5.77,2.45,8.91Zm14.38-28.72c-2.23,4.12-7.39,5.66-11.51,3.43-16.92-9.15-35.24-15.16-54.45-17.86-19.21-2.7-38.47-1.97-57.26,2.16-1.02.22-2.03.26-3.01.12-3.41-.48-6.33-3.02-7.11-6.59-1.01-4.58,1.89-9.11,6.47-10.12,20.77-4.57,42.06-5.38,63.28-2.4,21.21,2.98,41.46,9.62,60.16,19.74,4.13,2.23,5.66,7.38,3.43,11.51Zm15.94-32.38c-2.1,4.04-6.47,6.13-10.73,5.53-1.15-.16-2.28-.52-3.37-1.08-19.7-10.25-40.92-17.02-63.07-20.13-22.15-3.11-44.42-2.45-66.18,1.97-5.66,1.15-11.17-2.51-12.32-8.16-1.15-5.66,2.51-11.17,8.16-12.32,24.1-4.89,48.74-5.62,73.25-2.18,24.51,3.44,47.99,10.94,69.81,22.29,5.12,2.66,7.11,8.97,4.45,14.09Z',
  },
};

/** G-03 を当てられる行か。取得元のアイコンを持ち、画像がある外部の activity */
export const hasSourceIcon = (item: FeedItem): boolean =>
  item.type === 'external_activity' && item.source in SOURCE_ICONS && item.imageUrl !== null;

/** 絵文字だけを白黒にする（カタログの題の絵文字の指定） */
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

const PRINT = 'max-w-none grayscale contrast-125 brightness-[1.04] mix-blend-multiply';
const VERTICAL = '[writing-mode:vertical-rl] [text-orientation:mixed]';
/** カタログの `.m`（添え書き） */
const M = 'text-[12px] leading-[1.5] text-[var(--soft-carbon)]';
/** カタログの `.k`（添え書き、Source Sans 3 と字間） */
const K = `${sourceSans.className} text-[12px] leading-[1.5] tracking-[0.06em] text-[var(--soft-carbon)]`;

const Img = ({ src, className }: { src: string; className: string }) => (
  // eslint-disable-next-line @next/next/no-img-element -- 外部の取得元の画像も同じ要素で出すため
  <img src={src} alt="" className={className} />
);

export const TopCatalogCard = ({ variant, item }: { variant: CatalogVariant; item: FeedItem }) => {
  const link = linkOf(item);
  const image = imageOf(item);
  const title = withMonoEmoji(titleOf(item));
  const [kind, date] = notesOf(item);

  const body = (() => {
    switch (variant) {
      case 'B-02':
        return (
          <span className="relative block h-[640px] w-[225px] overflow-hidden">
            {image !== null && (
              <span className="absolute top-0 left-0 h-[640px] w-[140px] overflow-hidden">
                <Img
                  src={image}
                  className={`absolute top-[250px] left-[-250px] h-[140px] w-[640px] rotate-90 object-cover ${PRINT}`}
                />
              </span>
            )}
            <span className={`absolute top-0 right-0 text-[18px] leading-[1.8] ${VERTICAL}`}>
              {title}
            </span>
            <span className={`absolute right-[40px] bottom-0 ${M} ${VERTICAL}`}>
              {kind}　{date}
            </span>
          </span>
        );
      case 'C-01':
        return (
          <span className="relative block h-[340px] w-[225px] overflow-hidden bg-[var(--carbon-ink)]">
            {image !== null && (
              <Img
                src={image}
                className="absolute inset-0 h-full w-full max-w-none object-cover opacity-85 mix-blend-screen grayscale contrast-125 brightness-[1.04]"
              />
            )}
            <span className="absolute top-[14px] left-[14px] text-[12px] leading-[1.5] text-[var(--pressed-dust)]">
              {kind}
              <br />
              {date}
            </span>
            <span className="absolute bottom-[14px] left-[14px] w-[197px] text-[18px] leading-[1.6] text-[var(--mineral-dust)]">
              {title}
            </span>
          </span>
        );
      case 'F-01':
        return (
          <span className="flex w-[474px] flex-col gap-[10px] border-t border-[var(--soft-carbon)] pt-[12px]">
            <span className={`flex justify-between ${K}`}>
              <span>{kind}</span>
              <span>{date}</span>
            </span>
            <span className="text-[24px] leading-[1.45]">{title}</span>
            {item.type === 'note' && item.description !== null && (
              <span className="w-[400px] text-[13px] leading-[1.8] text-[var(--soft-carbon)]">
                {item.description}
              </span>
            )}
          </span>
        );
      case 'G-03': {
        const icon = item.type === 'external_activity' ? SOURCE_ICONS[item.source] : undefined;
        return (
          <span className="relative block h-[330px] w-[225px] overflow-hidden">
            {image !== null && (
              <span className="absolute top-0 left-0 h-[225px] w-[225px] overflow-hidden">
                <Img src={image} className={`absolute inset-0 h-full w-full object-cover ${PRINT}`} />
              </span>
            )}
            <span className="absolute top-[241px] left-0 w-[225px] text-[18px] leading-[1.8]">
              {title}
            </span>
            <span className={`absolute bottom-0 left-0 ${M}`}>
              {icon !== undefined && (
                <span className="inline-flex items-center gap-[6px]">
                  <svg width="21" height="20" viewBox={icon.viewBox} aria-hidden>
                    <path fill="#000000" d={icon.path} />
                  </svg>
                  <span>
                    {icon.label}
                    <span className={sourceSans.className}>↗</span>
                  </span>
                </span>
              )}
              <br />
              {date}
            </span>
          </span>
        );
      }
    }
  })();

  const className =
    'block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--deep-petrol)]';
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
