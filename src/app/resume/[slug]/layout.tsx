import type { ReactNode } from 'react';

// 公開の職務経歴書の色（名前空間 resume、src/app/resume/colors.css）。箱は作らず、文字と境界線の色だけを決める
const Layout = ({ children }: { children: ReactNode }) => (
  <div className="palette-resume contents">{children}</div>
);

export default Layout;
