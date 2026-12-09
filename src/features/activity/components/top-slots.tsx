import type { ReactNode } from 'react';

/** 枠 1 つ。位置と大きさは px で、刷り込み v9 のボードの値 */
export type TopSlot = { left: number; top: number; width: number; height: number };

/** 刷り込み v9 の枠の位置と大きさのとおりに、中身を置く。中身は枠で切る */
export const TopSlots = ({
  height,
  slots,
  children,
}: {
  height: number;
  slots: readonly TopSlot[];
  children: ReactNode[];
}) => (
  <div className="relative" style={{ height }}>
    {slots.map((slot, index) =>
      children[index] === undefined ? null : (
        <div key={index} className="absolute overflow-hidden" style={slot}>
          {children[index]}
        </div>
      ),
    )}
  </div>
);
