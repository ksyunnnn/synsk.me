// トップの下書き・lab・訪問者に見せる職務経歴書で使う書体（英語 Source Sans 3、日本語 Noto Sans JP）。読み込みはこのファイルだけで行う。
// 同じ組み合わせを複数のファイルで読み込むと、ビルドの前もって作る段階で書体のファイルが見つからずに失敗した（2026-11-04）
import { Noto_Sans_JP, Noto_Serif_JP, Shippori_Mincho, Source_Sans_3 } from 'next/font/google';

export const sourceSans = Source_Sans_3({
  subsets: ['latin'],
  weight: ['300', '400', '600', '700'],
  variable: '--font-source-sans',
});
export const notoSansJp = Noto_Sans_JP({
  weight: ['300', '400', '600'],
  preload: false,
  variable: '--font-noto-sans-jp',
});

export const fontFamily = `${sourceSans.style.fontFamily}, ${notoSansJp.style.fontFamily}, sans-serif`;

// トップの直近のアクティビティ一覧の書体（#410 の刷り込み v15）
export const notoSerifJp = Noto_Serif_JP({
  weight: ['400', '600'],
  preload: false,
  variable: '--font-noto-serif-jp',
});

// サイト名の書体（design/DESIGN.md の Typography 節、#410）
export const shipporiMincho = Shippori_Mincho({
  weight: '400',
  preload: false,
  variable: '--font-shippori-mincho',
});

// 書体の CSS 変数を宣言するクラス。<html> に付け、globals.css の束ねる層がこの変数を参照する
export const fontVariables = [sourceSans, notoSansJp, notoSerifJp, shipporiMincho]
  .map((font) => font.variable)
  .join(' ');
