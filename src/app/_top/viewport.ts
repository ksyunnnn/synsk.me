import type { Viewport } from 'next';

// theme-color はトークンの値を直に書く。meta の値は CSS の変数を読めない。design/DESIGN.md の wall-shadow（text）と同じ色。
// iOS 15〜18 の Safari はこの色をステータスバーと引っぱったときの部分に使う。Safari 26 の帯の色は html と body の
// 背景から決まる（src/shared/components/paper-canvas.tsx の注記と同じ。MDN の browser-compat-data の Safari の注記）。
// html と body の背景は detail-transition.css が塗る
export const PUBLIC_VIEWPORT: Viewport = { themeColor: '#23201f' };
