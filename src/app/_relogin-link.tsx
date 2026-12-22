'use client';

import { ERROR_ACTION } from '@/app/_error-page';
import { routes } from '@/shared/routes';

/** 戻り先（`returnTo`）は相対パスだと 400 で断られるので、URL の全体を渡す */
const logoutHref = (returnTo: string) =>
  `/cdn-cgi/access/logout?returnTo=${encodeURIComponent(returnTo)}`;

/**
 * Cloudflare Access からログアウトし、開こうとしていたページへ戻る。戻り先は Access が守るので、ログイン画面が出る
 * （https://developers.cloudflare.com/cloudflare-one/access-controls/access-settings/session-management/ ）。
 * JavaScript がつながる前に押したときは、管理画面のトップへ戻る。手元には Access がいないので、押しても動かない
 */
export const ReloginLink = () => (
  <a
    href={logoutHref(`${process.env.SITE_ORIGIN ?? 'https://synsk.me'}${routes.dash.index}`)}
    onClick={(event) => {
      event.currentTarget.href = logoutHref(location.href);
    }}
    className={ERROR_ACTION}
  >
    ログインし直す
  </a>
);
