/** サイト全体を表す一文（docs/CRAWLING.md）。トップの説明・カードの説明・RSS の説明に使う */
export const SITE_DESCRIPTION =
  'SYUNSUKE KOBASHI / 小橋俊介 / こばしゅん メガネをかけていることが多いです';

/** 書き手の紹介。note の詳細ページで、本文の後に出す */
export const AUTHOR_INTRODUCTION = {
  name: 'こばしゅん / 小橋俊介',
  text: 'いろいろな場所でプロダクトを作ってきました。メガネをかけていることが多いです。',
  /** `public/` の下の画像の経路 */
  imageSrc: '/profile-photo.jpg',
  links: [
    { label: 'X', href: 'https://x.com/ksyunnnn' },
    { label: 'note', href: '/notes' },
  ],
} as const;

/** サイトの紹介。note の詳細ページで、記事を読んだ人にこのサイトが何かを示す。`call` は声をかける所 */
export const SITE_INTRODUCTION = {
  text: '小橋俊介のポートフォリオです。作ったものや書いたものを、支離滅裂に置いてます。',
  call: { label: 'Hit me up✌️', href: 'https://x.com/ksyunnnn' },
} as const;
