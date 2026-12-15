import type { Viewport } from 'next';
import type { CSSProperties } from 'react';

/**
 * トップの色の変数。ページの根と Storybook の外側（.storybook/preview.tsx）に置く。色は
 * design/DESIGN.md の colors の名前で置く。値は DESIGN.md の仮の値
 */
export const TOP_COLORS = {
  '--deep-petrol': '#235350',
  '--mineral-dust': '#D8D1C2',
  '--pressed-dust': '#C9C1B0',
  '--carbon-ink': '#252C29',
  '--soft-carbon': '#465049',
  '--tool-grey': '#65675D',
} as CSSProperties;

// theme-color はトークンの値を直に書く。meta の値は CSS の変数を読めない。carbon-ink と同じ色。
// iOS 15〜18 の Safari はこの色をステータスバーと引っぱったときの部分に使う。Safari 26 の帯の色は html と body の
// 背景から決まる（src/shared/components/paper-canvas.tsx の注記と同じ。MDN の browser-compat-data の Safari の注記）。
// html と body の背景は detail-transition.css が塗る（#410）
export const TOP_VIEWPORT: Viewport = { themeColor: '#252c29' };
