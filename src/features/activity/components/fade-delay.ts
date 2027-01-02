import type { CSSProperties } from 'react';

/** 文が透ける・戻る順をばらす遅れ。0〜216ms を、隣どうしが揃わないように割り振る */
export const fadeDelay = (index: number) =>
  ({ '--fade-delay': `${((index * 7) % 10) * 24}ms` }) as CSSProperties;
