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
