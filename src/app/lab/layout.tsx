// lab はデザインの実験の置き場。lab の外のコードから lab のファイルを import しない
// lab の下のページは、すべて検索エンジンに載せない
import type { Metadata } from 'next';
import { LabContactEntry } from './_lab/LabContactEntry';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

const Layout = ({ children }: { children: React.ReactNode }) => (
  <>
    {children}
    <LabContactEntry />
  </>
);

export default Layout;
