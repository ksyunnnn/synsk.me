import type { ReactNode } from 'react';

// delay-visuals の色（名前空間 delay-visuals、src/app/lab/delay-visuals/colors.css）。箱は作らず、文字と境界線の色だけを決める
const Layout = ({ children }: { children: ReactNode }) => (
  <div className="palette-delay-visuals contents">{children}</div>
);

export default Layout;
