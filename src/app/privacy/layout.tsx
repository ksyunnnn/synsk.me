import '@/app/_top/layout.css';
import '@/app/_site-footer.css';
import './privacy.css';

/** プライバシーポリシーの CSS を読み込む。ページはキャッシュするため、CSS の読み込みをここに分ける */
const Layout = ({ children }: { children: React.ReactNode }) => children;

export default Layout;
