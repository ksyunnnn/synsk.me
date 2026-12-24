'use client';

import { ERROR_ACTION, ERROR_ACTION_QUIET, ErrorPage } from '@/app/_error-page';
import { fontVariables } from '@/lib/fonts';
import { routes } from '@/shared/routes';
import '@/app/globals.css';

/**
 * ページの描画中に投げられた例外（D1 から読み出せないなど）のときの表示。
 *
 * vinext は、`global-error.tsx` で描画した応答を 500 にし、`error.tsx` で
 * 描画した応答を 200 にする（`vinext/dist/server/app-page-boundary-render.js` の
 * `renderAppPageErrorBoundary`）。読み出せなかったことを状態コードでも伝えるため、
 * `error.tsx` を置かず、ここで受ける。
 *
 * 例外の中身を表示しない。note の題や本文を含みうるため。
 *
 * 読み出せないときの画面なので、データを読まない。ルートの layout を置き換えるので、書体の変数と globals.css をここでも読み込む
 */
const GlobalError = () => (
  <html lang="ja" className={fontVariables}>
    <body>
      <title>ページを開けませんでした | synsk.me</title>
      <ErrorPage
        code="500"
        heading="ページを開けませんでした"
        actions={
          <>
            <button
              type="button"
              onClick={() => location.reload()}
              className={`cursor-pointer ${ERROR_ACTION}`}
            >
              もう一度開く
            </button>
            {/* 例外の後の画面の状態を引き継がないよう、Link でなく a で開き直す */}
            <a href={routes.top} className={ERROR_ACTION_QUIET}>
              トップへ戻る
            </a>
          </>
        }
      >
        こちらの不具合で、うまく読み出せていません。少しおいて、もう一度開いてみてください。続くようなら、DM
        で教えてもらえると助かります。
      </ErrorPage>
    </body>
  </html>
);

export default GlobalError;
