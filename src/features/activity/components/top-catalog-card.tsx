import { Fragment, type ReactNode } from 'react';
import { imageOf, linkOf, notesOf, titleOf } from '@/features/activity/components/top-card';
import { sourceLabel } from '@/features/activity/domain/external-activity';
import type { FeedItem } from '@/features/activity/domain/feed';
import { sourceSans } from '@/lib/fonts';

/**
 * トップのカード。承認したカードの型のカタログ（#410、
 * https://claude.ai/artifact/DRjLaPyqtPGK1J8P5YrLQd#artboard-Catalog ）の指定を写す。
 * 外部の activity の添え書きは G-03（アイコン＋取得元＋↗）にする。外部の activity の画像は、文字が
 * 焼き込まれた OGP が多く題と二重に読めるため使わない。Spotify のジャケットだけを使う
 */
export type CatalogVariant =
  'A-01' | 'B-01' | 'B-02' | 'C-01' | 'D-01' | 'E-01' | 'E-02' | 'F-01' | 'F-02' | 'H-01' | 'H-02';

/** カタログの G-03 のアイコン（各サービスの形を黒・21px）。カタログのボードから写した値 */
const SOURCE_ICONS: Record<string, { height: number; viewBox: string; path: string }> = {
  spotify: {
    height: 20,
    viewBox: '0 0 236.05 225.25',
    path: 'm122.37,3.31C61.99.91,11.1,47.91,8.71,108.29c-2.4,60.38,44.61,111.26,104.98,113.66,60.38,2.4,111.26-44.6,113.66-104.98C229.74,56.59,182.74,5.7,122.37,3.31Zm46.18,160.28c-1.36,2.4-4.01,3.6-6.59,3.24-.79-.11-1.58-.37-2.32-.79-14.46-8.23-30.22-13.59-46.84-15.93-16.62-2.34-33.25-1.53-49.42,2.4-3.51.85-7.04-1.3-7.89-4.81-.85-3.51,1.3-7.04,4.81-7.89,17.78-4.32,36.06-5.21,54.32-2.64,18.26,2.57,35.58,8.46,51.49,17.51,3.13,1.79,4.23,5.77,2.45,8.91Zm14.38-28.72c-2.23,4.12-7.39,5.66-11.51,3.43-16.92-9.15-35.24-15.16-54.45-17.86-19.21-2.7-38.47-1.97-57.26,2.16-1.02.22-2.03.26-3.01.12-3.41-.48-6.33-3.02-7.11-6.59-1.01-4.58,1.89-9.11,6.47-10.12,20.77-4.57,42.06-5.38,63.28-2.4,21.21,2.98,41.46,9.62,60.16,19.74,4.13,2.23,5.66,7.38,3.43,11.51Zm15.94-32.38c-2.1,4.04-6.47,6.13-10.73,5.53-1.15-.16-2.28-.52-3.37-1.08-19.7-10.25-40.92-17.02-63.07-20.13-22.15-3.11-44.42-2.45-66.18,1.97-5.66,1.15-11.17-2.51-12.32-8.16-1.15-5.66,2.51-11.17,8.16-12.32,24.1-4.89,48.74-5.62,73.25-2.18,24.51,3.44,47.99,10.94,69.81,22.29,5.12,2.66,7.11,8.97,4.45,14.09Z',
  },
  github: {
    height: 21,
    viewBox: '0 0 24 24',
    path: 'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12',
  },
  zenn: {
    height: 21,
    viewBox: '0 0 24 24',
    path: 'M.264 23.771h4.984c.264 0 .498-.147.645-.352L19.614.874c.176-.293-.029-.645-.381-.645h-4.72c-.235 0-.44.117-.557.323L.03 23.361c-.088.176.029.41.234.41zM17.445 23.419l6.479-10.408c.205-.323-.029-.733-.41-.733h-4.691c-.176 0-.352.088-.44.235l-6.655 10.643c-.176.264.029.616.352.616h4.779c.234-.001.468-.118.586-.353z',
  },
  qiita: {
    height: 21,
    viewBox: '0 0 24 24',
    path: 'M12 0C5.3726 0 0 5.3726 0 12s5.3726 12 12 12c3.3984 0 6.4665-1.413 8.6498-3.6832-.383-.0574-.7746-.2062-1.1466-.4542-.7145-.4763-1.3486-.9263-1.6817-1.674-1.2945 1.3807-3.0532 1.835-5.1822 2.0503-4.311.4359-8.0456-1.4893-8.4979-6.2996-.1922-2.045.2628-3.989 1.1804-5.582l-.5342-2.1009c-.0862-.3652.2498-.7126.6057-.6262l1.8456.448c1.0974-.9012 2.4249-1.49 3.8892-1.638 1.2526-.1267 2.467.0834 3.571.5624l1.7348-1.0494c.3265-.1974.7399.0257.7711.4164l.1 2.4747v.0002c1.334 1.4084 2.2424 3.3319 2.4478 5.516.116 1.2339-.012 2.1776-.339 3.078-.1531.4215-.1992.7778.0776 1.1305.2674.3408.6915 1.0026 1.1644.8917.7107-.1666 1.4718-.1223 1.9422.1715C23.4925 15.9525 24 14.0358 24 12c0-6.6274-5.3726-12-12-12Zm-.0727 5.727a5.2731 5.2731 0 0 0-.6146.0273c-2.2084.2233-3.9572 1.8135-4.4937 3.8484l-1.3176-.1996-.014.2589 1.2972.1407c-.0352.1497-.0643.2384-.086.3923l-1.1319.0902.0103.2025 1.1032-.088c-.0194.1713-.031.2814-.0332.4565l-1.0078.412.0495.2499.9598-.4492c.002.1339.008.2053.0207.3407.2667 2.8371 2.6364 3.3981 5.4677 3.1118 2.8312-.2863 5.0517-1.3114 4.785-4.1486-.013-.1361-.0324-.2068-.0553-.3392l1.0397.2257.0242-.229-1.0906-.207c-.0342-.1687-.0765-.271-.1264-.4327l1.1208-.1374-.0158-.2019-1.1499.1409a5.1093 5.1093 0 0 0-.1665-.4259l1.2665-.4042-.0397-.2536-1.3471.4667c-.819-1.7168-2.5002-2.8224-4.4546-2.8482Z',
  },
  speakerdeck: {
    height: 21,
    viewBox: '0 0 24 24',
    path: 'M10.025 13.875H4.687a4.688 4.688 0 0 1 0-9.375h6.227a1.875 1.875 0 0 1 0 3.75H4.592a.937.937 0 1 0 0 1.875h5.337a4.687 4.687 0 1 1 0 9.375H1.875a1.875 1.875 0 0 1 0-3.75h8.15a.938.938 0 0 0 0-1.875zM13.97 19.5a5.635 5.635 0 0 0 2.396-3.75h3.026a.93.93 0 0 0 .921-.938V9.189a.93.93 0 0 0-.921-.938h-5.497c.438-.498.704-1.155.704-1.875s-.266-1.377-.704-1.875h6.418C22.35 4.5 24 6.179 24 8.25v7.5c0 2.071-1.65 3.75-3.687 3.75H13.97z',
  },
};

/** カードに出す画像。外部の activity は Spotify のジャケットだけ */
export const cardImageOf = (item: FeedItem): string | null => {
  if (item.type === 'external_activity' && item.source !== 'spotify') return null;
  return imageOf(item);
};

/** 正方形の画像（ジャケット）か */
const isSquare = (item: FeedItem) => item.type === 'external_activity' && item.source === 'spotify';

/** 型ごとの高さ（px）。F-01・F-02 は中身で決まるので無い */
export const catalogHeightOf = (variant: CatalogVariant, item: FeedItem): number | null => {
  switch (variant) {
    case 'A-01':
      return isSquare(item) ? 330 : 390;
    case 'B-01':
      return 520;
    case 'B-02':
      return 640;
    case 'C-01':
      return 340;
    case 'D-01':
      return 380;
    case 'E-01':
      return 300;
    case 'E-02':
      return 168;
    case 'H-01':
    case 'H-02':
      return 300;
    case 'F-01':
    case 'F-02':
      return null;
  }
};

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
/** カタログの `.m` */
const M = 'text-[12px] leading-[1.5] text-[var(--soft-carbon)]';
/** カタログの `.k` */
const K = `${sourceSans.className} text-[12px] leading-[1.5] tracking-[0.06em] text-[var(--soft-carbon)]`;

/** 題から 1〜997 の数を決める。カードごとの紙の模様の種にする（試し） */
const seedOf = (text: string) =>
  [...text].reduce((sum, ch) => (sum * 31 + (ch.codePointAt(0) ?? 0)) % 997, 7) + 1;

/**
 * カード自身の紙のざらつき（試し）。地の粒（baseFrequency 0.85）より粗い粒にして、手前にあるように
 * 見せる。粒の縦横の比・模様・タイルの大きさは、カードごとに種から変える。`tone` は面の明暗で、
 * 明るい面は暗い粒を乗算、暗い面は明るい粒を screen で重ねる
 */
const grainOf = (seed: number, tone: 'light' | 'dark'): React.CSSProperties => {
  const fx = (0.55 + (seed % 7) * 0.03).toFixed(2);
  const fy = (0.55 + (seed % 5) * 0.05).toFixed(2);
  const size = 180 + (seed % 4) * 20;
  const matrix =
    tone === 'light'
      ? '0 0 0 0 0.15  0 0 0 0 0.16  0 0 0 0 0.14  0.9 0 0 0 -0.32'
      : '0 0 0 0 0.86  0 0 0 0 0.83  0 0 0 0 0.77  0.9 0 0 0 -0.38';
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}'><filter id='g' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='${fx} ${fy}' numOctaves='3' seed='${seed}' stitchTiles='stitch'/><feColorMatrix type='matrix' values='${matrix}'/></filter><rect width='100%' height='100%' filter='url(#g)'/></svg>`;
  return {
    backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`,
    mixBlendMode: tone === 'light' ? 'multiply' : 'screen',
    opacity: tone === 'light' ? 0.55 : 0.3,
  };
};

const GRAIN = 'pointer-events-none absolute inset-0';
/** カード全体を1枚の紙にする（試し）。画像も文字もこの紙に刷り、重ね合わせをカードの中で閉じる */
const OWN_PAPER = 'relative isolate bg-[var(--mineral-dust)]';

const Img = ({
  src,
  className,
  style,
}: {
  src: string;
  className: string;
  style?: React.CSSProperties;
}) => (
  // eslint-disable-next-line @next/next/no-img-element -- 外部の取得元の画像も同じ要素で出すため
  <img src={src} alt="" className={className} style={style} />
);

export const TopCatalogCard = ({
  variant,
  item,
  width,
}: {
  variant: CatalogVariant;
  item: FeedItem;
  /** F-01 の幅。カタログは 474（G-03 の例は 225） */
  width: number;
}) => {
  const link = linkOf(item);
  const image = cardImageOf(item);
  const title = withMonoEmoji(titleOf(item));
  const [notedKind, date] = notesOf(item);
  const icon = item.type === 'external_activity' ? SOURCE_ICONS[item.source] : undefined;
  // 外部の activity の種類の欄は G-03：アイコン＋取得元＋↗
  const kind =
    item.type === 'external_activity' ? (
      <span className="inline-flex items-center gap-[6px]">
        {icon !== undefined && (
          <svg width="21" height={icon.height} viewBox={icon.viewBox} aria-hidden>
            <path fill="#000000" d={icon.path} />
          </svg>
        )}
        <span>
          {sourceLabel(item.source)}
          <span className={sourceSans.className}>↗</span>
        </span>
      </span>
    ) : (
      notedKind
    );
  const description = item.type === 'note' ? item.description : null;
  const year = date.slice(0, 4);
  const seed = seedOf(titleOf(item));

  const body = (() => {
    switch (variant) {
      case 'A-01': {
        const imageHeight = isSquare(item) ? 225 : 168;
        return (
          <span
            className="relative block w-[225px]"
            style={{ height: catalogHeightOf(variant, item) ?? 0 }}
          >
            {image !== null && (
              <span
                className={`absolute top-0 left-0 w-[225px] overflow-hidden`}
                style={{ height: imageHeight }}
              >
                <Img
                  src={image}
                  className={`absolute inset-0 h-full w-full object-cover ${PRINT}`}
                />
              </span>
            )}
            <span
              className="absolute left-0 w-[225px] text-[18px] leading-[1.8]"
              style={{ top: imageHeight + 16 }}
            >
              {title}
            </span>
            <span className={`absolute bottom-0 left-0 ${M}`}>
              {kind}
              <br />
              {date}
            </span>
          </span>
        );
      }
      case 'B-01':
      case 'B-02': {
        const [height, band, metaLeft] = variant === 'B-01' ? [520, 120, 136] : [640, 140, null];
        return (
          <span className="relative block w-[225px]" style={{ height }}>
            {image !== null && (
              <span
                className={`absolute top-0 left-0 overflow-hidden`}
                style={{ width: band, height }}
              >
                {/* 横長に置いて 90° 回し、縦の帯にする */}
                <Img
                  src={image}
                  className={`absolute rotate-90 object-cover ${PRINT}`}
                  style={{
                    width: height,
                    height: band,
                    left: -(height - band) / 2,
                    top: (height - band) / 2,
                  }}
                />
              </span>
            )}
            <span
              className={`absolute top-0 right-0 text-[18px] leading-[1.8] ${VERTICAL}`}
              style={{ height }}
            >
              {title}
            </span>
            <span
              className={`absolute bottom-0 ${M} ${VERTICAL}`}
              style={metaLeft === null ? { right: 40 } : { left: metaLeft }}
            >
              {kind}　{date}
            </span>
          </span>
        );
      }
      case 'C-01':
        return (
          <span
            className={`relative isolate block h-[340px] w-[225px] overflow-hidden bg-[var(--carbon-ink)]`}
          >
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
      case 'D-01':
        return (
          <span className="relative block h-[380px] w-[225px] overflow-hidden">
            <span
              className={`${sourceSans.className} absolute top-[-8px] left-[-6px] text-[112px] leading-none tracking-[0.02em] text-[var(--pressed-dust)] ${VERTICAL}`}
            >
              {year}
            </span>
            <span
              className={`absolute top-0 right-0 h-[380px] text-[24px] leading-[1.4] ${VERTICAL}`}
            >
              {title}
            </span>
            <span className={`absolute bottom-0 left-0 ${M}`}>
              {kind}
              <br />
              {date}
            </span>
          </span>
        );
      case 'E-01':
        return (
          <span className="relative block h-[300px] w-[474px]">
            <span
              className={`absolute top-0 left-0 isolate h-[300px] w-[300px] overflow-hidden bg-[var(--pressed-dust)]`}
            >
              {image !== null && (
                <Img
                  src={image}
                  className={`absolute inset-0 h-full w-full object-cover ${PRINT}`}
                />
              )}
            </span>
            <span className={`absolute top-0 left-[324px] ${K} ${VERTICAL}`}>
              {kind}　{date}
            </span>
            <span
              className={`absolute top-0 right-0 h-[300px] text-[18px] leading-[1.8] ${VERTICAL}`}
            >
              {title}
            </span>
          </span>
        );
      case 'E-02':
        return (
          <span className={`relative isolate block h-[168px] w-[474px] bg-[var(--pressed-dust)]`}>
            <span className="absolute top-0 left-0 isolate h-[168px] w-[224px] overflow-hidden bg-[var(--mineral-dust)]">
              {image !== null && (
                <Img
                  src={image}
                  className={`absolute inset-0 h-full w-full object-cover ${PRINT}`}
                />
              )}
            </span>
            <span className="absolute top-[12px] left-[240px] w-[218px] text-[18px] leading-[1.6]">
              {title}
            </span>
            <span
              className={`absolute right-[16px] bottom-[12px] left-[240px] flex justify-between ${K}`}
            >
              <span>{kind}</span>
              <span>{date}</span>
            </span>
          </span>
        );
      case 'F-01':
        return (
          <span
            className="flex flex-col gap-[10px] border-t border-[var(--soft-carbon)] pt-[12px]"
            style={{ width }}
          >
            <span className={`flex flex-wrap items-center justify-between gap-x-[12px] ${K}`}>
              <span>{kind}</span>
              <span>{date}</span>
            </span>
            <span className="text-[24px] leading-[1.45]">{title}</span>
            {description !== null && (
              <span
                className="text-[13px] leading-[1.8] text-[var(--soft-carbon)]"
                style={{ width: Math.min(400, width) }}
              >
                {description}
              </span>
            )}
          </span>
        );
      case 'F-02':
        return (
          <span
            className={`relative isolate flex w-[474px] flex-col gap-[10px] bg-[var(--pressed-dust)] p-[20px]`}
          >
            <span className={K}>{kind}</span>
            <span className="text-[24px] leading-[1.45]">{title}</span>
            {description !== null && (
              <span className="text-[13px] leading-[1.8] text-[var(--soft-carbon)]">
                {description}
              </span>
            )}
            <span className={`mt-[6px] ${K}`}>{date}</span>
          </span>
        );
      case 'H-01':
        return (
          <span className="relative block h-[300px] w-[225px]">
            <span
              className={`absolute top-0 left-0 h-[300px] text-[18px] leading-[1.8] ${VERTICAL}`}
            >
              {title}
            </span>
            <span className={`absolute top-0 left-[36px] ${K} ${VERTICAL}`}>
              {kind}　{date}
            </span>
            <span
              className={`absolute top-0 right-0 isolate h-[300px] w-[150px] overflow-hidden bg-[var(--pressed-dust)]`}
            >
              {image !== null && (
                <Img
                  src={image}
                  className={`absolute inset-0 h-full w-full object-cover ${PRINT}`}
                />
              )}
            </span>
          </span>
        );
      case 'H-02':
        return (
          <span className="relative block h-[300px] w-[225px]">
            <span
              className={`absolute top-0 left-0 h-[300px] text-[24px] leading-[1.4] ${VERTICAL}`}
            >
              {title}
            </span>
            <span
              className={`absolute top-0 right-0 isolate h-[227px] w-[170px] overflow-hidden bg-[var(--pressed-dust)]`}
            >
              {image !== null && (
                <Img
                  src={image}
                  className={`absolute inset-0 h-full w-full object-cover ${PRINT}`}
                />
              )}
            </span>
            <span className={`absolute top-[239px] right-0 left-[55px] flex justify-between ${K}`}>
              <span>{kind}</span>
              <span>{date}</span>
            </span>
          </span>
        );
    }
  })();

  // カードの紙のざらつきは、カード全体に1枚だけかける。暗い地の C-01 は明るい粒
  const card = (
    <>
      {body}
      <span
        aria-hidden
        className={GRAIN}
        style={grainOf(seed, variant === 'C-01' ? 'dark' : 'light')}
      />
    </>
  );
  const className = `block ${OWN_PAPER} focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--deep-petrol)]`;
  if (link === null) return <div className={className}>{card}</div>;
  return (
    <a
      href={link.href}
      {...(link.isExternal && { target: '_blank', rel: 'noopener noreferrer' })}
      className={className}
    >
      {card}
    </a>
  );
};
