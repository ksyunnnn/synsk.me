import { describe, expect, it } from 'vitest';
import { showcaseLayoutOf } from '@/features/project/domain/showcase-layout';

/** 公開の実績の詳細を 2 列にするか 1 列に積むか（issue #519） */
const WIDE = 16 / 9;
const image = {
  source: { kind: 'external', url: 'x' },
  alt: '',
  title: null,
  caption: null,
} as const;
const TALL = 1 / 2;
const layoutOf = (
  length: number,
  coverRatio: number | null,
  imageRatios: number[],
  bodyImages: number,
) =>
  showcaseLayoutOf({
    title: '作り物の実績の題',
    segments: [
      { kind: 'text', body: 'あ'.repeat(length) },
      { kind: 'images', images: Array(bodyImages).fill(image) },
    ],
    ratioOf: () => WIDE,
    coverRatio,
    imageRatios,
  });

describe('showcaseLayoutOf', () => {
  it.each([
    ['文章が画像に収まれば 2 列', 140, WIDE, [], 0, 'beside'],
    ['文章が画像よりずっと長ければ 1 列', 800, WIDE, [], 0, 'stacked'],
    ['同じ長さの文章でも、画像を多く並べれば 2 列', 800, WIDE, [WIDE, WIDE], 0, 'beside'],
    [
      '2 枚目から 2 枚ずつ並ぶ横長は、1 行の高さで数える',
      800,
      null,
      [WIDE, WIDE, WIDE],
      0,
      'stacked',
    ],
    ['横に並ぶ縦長は、1 行の高さで数える', 800, null, [TALL, TALL, TALL], 0, 'stacked'],
    ['本文に画像を多く書けば 1 列', 140, WIDE, [], 4, 'stacked'],
    ['傍らに置く画像が無ければ 1 列', 140, null, [], 0, 'stacked'],
  ] as const)('%s', (_, length, coverRatio, imageRatios, bodyImages, layout) => {
    expect(layoutOf(length, coverRatio, [...imageRatios], bodyImages)).toBe(layout);
  });
});
