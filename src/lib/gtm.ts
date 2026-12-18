import { routes } from '@/shared/routes';

type WindowWithDataLayer = Window & {
  dataLayer: Record<string, unknown>[];
};

declare const window: WindowWithDataLayer;

export const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

/** オーナーだけの管理画面は計測しない */
export const isMeasured = (pathname: string) => !`${pathname}/`.startsWith(`${routes.dash.index}/`);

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
