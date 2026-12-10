import type { ReactNode } from 'react';

/** 枠 1 つ。位置と幅は px で、刷り込み v9 のボードの値。高さは中のカードの型が決める */
export type TopSlot = { left: number; top: number; width: number };

/** 刷り込み v9 の枠の位置と幅のとおりに、中身を置く */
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
        <div
          key={index}
          className="absolute"
          style={{ left: slot.left, top: slot.top, width: slot.width }}
        >
          {children[index]}
        </div>
      ),
    )}
  </div>
);
