import { describe, expect, it, vi } from 'vitest';
import { layoutTop, type TopArrangement } from '@/features/activity/components/top-layout';
import type { TopCardView } from '@/features/activity/domain/top-card-view';

// next/font はビルドのときに置き換わるので、単体の検査では動かない
vi.mock('@/lib/fonts', () => ({ sourceSans: { className: '' } }));

const viewOf = (n: number, over: Partial<TopCardView> = {}): TopCardView => ({
  type: 'project',
  title: `実績${n}`,
  kind: '個人 · 開発',
  date: '2026-01-01',
  description: null,
  image: '/image.png',
  isSquareImage: false,
  link: null,
  source: null,
  ...over,
});
const viewsOf = (count: number, over: (n: number) => Partial<TopCardView> = () => ({})) =>
  Array.from({ length: count }, (_, index) => viewOf(index + 1, over(index + 1)));

const cardsOf = (tree: TopArrangement | null): { title: string; shape: string }[] => {
  if (tree === null) return [];
  if ('leaf' in tree)
    return tree.leaf === 'name' ? [] : [{ title: tree.leaf.view.title, shape: tree.leaf.shape }];
  return ('stack' in tree ? tree.stack : tree.row).flatMap(cardsOf);
};
const titlesOf = (tree: TopArrangement | null) => cardsOf(tree).map(({ title }) => title);
const shapeOf = (tree: TopArrangement | null, n: number) =>
  cardsOf(tree).find(({ title }) => title === `実績${n}`)?.shape;
const titles = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, index) => `実績${from + index}`);
const sorted = (list: string[]) => [...list].sort();

describe('layoutTop', () => {
  it.each([0, 1, 2, 5, 6, 7, 19, 24, 25, 60])(
    '%i 行のすべてを、3 列でも 2 列でも 1 回ずつ出す',
    (count) => {
      for (const image of ['/image.png', null]) {
        const { areaA, areaB, narrowA, narrowB } = layoutTop(viewsOf(count, () => ({ image })));
        expect(sorted([...titlesOf(areaA), ...titlesOf(areaB)])).toEqual(sorted(titles(1, count)));
        expect(sorted([...titlesOf(narrowA), ...titlesOf(narrowB)])).toEqual(
          sorted(titles(1, count)),
        );
      }
    },
  );

  it('新しい 5 行を一覧の前に、残りを後ろに置く', () => {
    const { areaA, areaB } = layoutTop(viewsOf(24));
    expect(sorted(titlesOf(areaA))).toEqual(sorted(titles(1, 5)));
    expect(sorted(titlesOf(areaB))).toEqual(sorted(titles(6, 24)));
  });

  it('2 番目に画像が無いときは、丈を短くして、6 番目も一覧の前に置く', () => {
    const { areaA } = layoutTop(viewsOf(24, (n) => (n === 2 ? { image: null } : {})));
    expect(sorted(titlesOf(areaA))).toEqual(sorted(titles(1, 6)));
    expect(shapeOf(areaA, 2)).toBe('tallYear');
  });

  it.each([6, 7, 12, 13, 24, 45])('狭い画面でも、%i 行が上の段ほど新しい', (count) => {
    for (const imageAt of [
      () => '/image.png',
      () => null,
      (n: number) => (n % 2 ? '/a.png' : null),
    ]) {
      const { narrowB } = layoutTop(viewsOf(count, (n) => ({ image: imageAt(n) })));
      if (narrowB === null) continue;
      if (!('stack' in narrowB)) throw new Error('段の積みになっていない');
      const rows = narrowB.stack.map((row) =>
        titlesOf(row).map((title) => Number(title.replace('実績', ''))),
      );
      rows.slice(1).forEach((row, index) => {
        expect(Math.min(...row)).toBeGreaterThan(Math.max(...rows[index]));
      });
    }
  });

  it('1 番目は、画像の有無で形を変える', () => {
    expect(shapeOf(layoutTop(viewsOf(1)).areaA, 1)).toBe('lead');
    expect(shapeOf(layoutTop(viewsOf(1, () => ({ image: null }))).areaA, 1)).toBe('textPlain');
  });

  it('実績でない画像つきの行は、画像を横倒しにする縦の帯にも、題を画像に重ねる Dark にもしない', () => {
    for (const isSquareImage of [true, false])
      for (const length of [4, 14, 40]) {
        const views = viewsOf(45, () => ({
          type: 'external_activity',
          title: '題'.repeat(length),
          isSquareImage,
        }));
        const { areaA, areaB, narrowA, narrowB } = layoutTop(views);
        const shapes = [areaA, areaB, narrowA, narrowB].flatMap(cardsOf).map(({ shape }) => shape);
        expect(shapes).toHaveLength(90);
        for (const shape of ['tallStrip', 'tallDark', 'dark']) expect(shapes).not.toContain(shape);
      }
  });

  it('2 列幅の枠では、題が長くても画像を残す', () => {
    const { areaB } = layoutTop(viewsOf(7, (n) => (n === 7 ? { title: '長'.repeat(55) } : {})));
    expect(cardsOf(areaB)).toContainEqual({ title: '長'.repeat(55), shape: 'lead' });
  });

  it('どの形にも収まらない長い題も、飛ばさずに文字だけで出す', () => {
    const title = '長'.repeat(200);
    const { areaA } = layoutTop([viewOf(1), viewOf(2), viewOf(3, { title }), viewOf(4)]);
    expect(cardsOf(areaA)).toContainEqual({ title, shape: 'textPlain' });
  });

  it('行が無ければ、名前だけを出す', () => {
    const { areaA, areaB, narrowB } = layoutTop([]);
    expect(JSON.stringify(areaA)).toContain('name');
    expect(areaB).toBeNull();
    expect(narrowB).toBeNull();
  });
});
