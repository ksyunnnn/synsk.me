/** サイト全体を表す一文（docs/CRAWLING.md）。トップの説明・カードの説明・RSS の説明に使う */
export const SITE_DESCRIPTION =
  'SYUNSUKE KOBASHI / 小橋俊介 / こばしゅん メガネをかけていることが多いです';

const SITE_HOST = 'synsk.me';

/**
 * リンクの開き方。サイトの外へ行く http(s) の URL は別のタブで、サイトの中は同じタブで開く。
 * `2024.synsk.me` のような別のホストは、別のサイトとして扱う
 */
export const linkTargetOf = (href: string): { target?: '_blank'; rel?: string } => {
  // `URL.parse` は Safari 18 からで、最低限の Safari 17.6 に無い（docs/BROWSER_SUPPORT.md）
  const base = `https://${SITE_HOST}`;
  const url = URL.canParse(href, base) ? new URL(href, base) : null;
  const isExternal = url !== null && /^https?:$/.test(url.protocol) && url.host !== SITE_HOST;
  return isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {};
};

/** 書き手の X のアカウント */
export const X_URL = 'https://x.com/ksyunnnn';

/** 書き手の紹介。note の詳細ページで、本文の後に出す */
export const AUTHOR_INTRODUCTION = {
  name: 'こばしゅん / 小橋俊介',
  text: 'いろいろな場所でプロダクトを作ってきました。メガネをかけていることが多いです。',
  /** `public/` の下の画像の経路 */
  imageSrc: '/profile-photo.jpg',
  links: [
    { label: 'Twitter', href: X_URL },
    { label: 'note', href: '/notes' },
  ],
} as const;

/** サイトの紹介。フッターで、このサイトが何かを示す */
export const SITE_INTRODUCTION =
  '小橋俊介のポートフォリオです。作ったものや書いたものを、支離滅裂に置いてます。 Hit me up✌️';
