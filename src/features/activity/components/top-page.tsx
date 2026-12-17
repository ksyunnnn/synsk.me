import type { ReactNode } from 'react';
import { TopCard } from '@/features/activity/components/top-card';
import type { TopArrangement } from '@/features/activity/components/top-layout';

/** 枠 1 つ。位置と幅は px で、刷り込み v9 のボードの値。高さは中のカードの型が決める */
export type TopSlot = { left: number; top: number; width: number };

/**
 * 積み方のとおりに、カードを縦の積みと横の並びの入れ子で置く（試し）。間はどれも 24px。
 * 位置は描画のときに中身の高さで決まるので、ブラウザで測り直さない。名前の枠には `name` を置く。
 * 名前は activity のデータを持たないので、ページ（src/app/_top/name.tsx）から受け取る
 */
export const TopPage = ({
  arrangement,
  name,
}: {
  arrangement: TopArrangement | null;
  name: ReactNode;
}) => {
  if (arrangement === null) return null;
  if ('leaf' in arrangement) {
    const { leaf } = arrangement;
    return leaf === 'name' ? (
      name
    ) : (
      <TopCard shape={leaf.shape} view={leaf.view} width={leaf.slot.width} />
    );
  }
  if ('stack' in arrangement) {
    return (
      <div className="flex shrink-0 flex-col gap-[24px]" style={{ width: arrangement.width }}>
        {arrangement.stack.map((child, index) => (
          <TopPage key={index} arrangement={child} name={name} />
        ))}
      </div>
    );
  }
  return (
    <div className="flex items-start gap-[24px]">
      {arrangement.row.map((child, index) => (
        <TopPage key={index} arrangement={child} name={name} />
      ))}
    </div>
  );
};
