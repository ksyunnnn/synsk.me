import Link from 'next/link';
import { ERROR_ACTION_QUIET, ErrorPage } from '@/app/_error-page';
import { ReloginLink } from '@/app/_relogin-link';
import { routes } from '@/shared/routes';

// `forbidden()` が呼ばれたときの表示。オーナーでない要求を `src/proxy.ts` が
// `/dash/forbidden` へ rewrite し、そこで呼ぶ。
// このファイルがないと、vinext 1.2.1 ではリンクで移動したときの 403 を受け止める画面がなく、
// 画面全体が消える。ページを直接開いたときは、ストリーミングの前に 403 が決まる
const Forbidden = () => (
  <ErrorPage
    code="403"
    heading="認証が必要なページです"
    actions={
      <>
        <ReloginLink />
        <Link href={routes.top} className={ERROR_ACTION_QUIET}>
          トップへ戻る
        </Link>
      </>
    }
  >
    許可されたアカウントでログインすると開けます。
  </ErrorPage>
);

export default Forbidden;
