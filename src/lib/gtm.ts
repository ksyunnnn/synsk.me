import { routes } from '@/shared/routes';

/** GTM のコンテナに入っている GA4 のタグの測定 ID */
const GA4_ID = 'G-1PRGMVZRYZ';

type WindowWithDataLayer = Window & {
  dataLayer: Record<string, unknown>[];
  [key: `ga-disable-${string}`]: boolean;
};

declare const window: WindowWithDataLayer;

export const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

/** 計測しない経路の前半。オーナーだけの画面と、URL を知る人だけが読める職務経歴書 */
const UNMEASURED_PREFIXES = [`${routes.dash.index}/`, routes.resume('')];

export const isMeasured = (pathname: string) =>
  !UNMEASURED_PREFIXES.some((prefix) => `${pathname}/`.startsWith(prefix));

/**
 * 読み込み済みの GA4 の送信を、ページを読み込み直すまで止める。GA4 は画面の中の移動も自分で
 * 送るため、タグを出さないだけでは計測しない経路の URL が送られる。途中で再開すると、その URL を
 * 直前のページとして送る
 * （https://developers.google.com/tag-platform/security/guides/privacy）
 */
export const stopLoadedGa = () => {
  if (typeof window.dataLayer !== 'undefined') window[`ga-disable-${GA4_ID}`] = true;
};

export const pageview = (url: string) => {
  if (typeof window.dataLayer !== 'undefined') {
    window.dataLayer.push({
      event: 'pageview',
      page: url,
    });
  } else {
    // eslint-disable-next-line no-console
    console.log({
      event: 'pageview',
      page: url,
    });
  }
};
