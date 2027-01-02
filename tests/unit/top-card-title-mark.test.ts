import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { TopCard, type TopCardShape } from '@/features/activity/components/top-card';
import type { TopCardView } from '@/features/activity/domain/top-card-view';

// next/font はビルドのときに置き換わるので、単体の検査では動かない
vi.mock('@/lib/fonts', () => ({ sourceSans: { className: '' } }));

// 形を足したときに、型の検査がここに足すことを求める
const SHAPES: Record<TopCardShape, true> = {
  stacked: true,
  shortStrip: true,
  tallStrip: true,
  dark: true,
  tallDark: true,
  year: true,
  tallYear: true,
  lead: true,
  wideSpread: true,
  wideBand: true,
  textPlain: true,
  textFilled: true,
  columnPortrait: true,
  columnCaptioned: true,
};

const view: TopCardView = {
  type: 'project',
  title: '題の文字',
  kind: '個人 · 開発',
  date: '2026-01-01',
  description: '説明文',
  image: '/image.png',
  isSquareImage: false,
  link: { href: '/projects/sample', isExternal: false },
  source: null,
};

describe('カードの題の印', () => {
  it.each(Object.keys(SHAPES) as TopCardShape[])('%s は、題の要素 1 つにだけ印を持つ', (shape) => {
    const html = renderToStaticMarkup(createElement(TopCard, { shape, view, width: 225 }));
    expect(html.match(/data-top-card-title/g)).toHaveLength(1);
    expect(html).toMatch(/data-top-card-title[^>]*>題の文字</);
  });
});
