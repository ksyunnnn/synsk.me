/**
 * どの職務経歴書から来たかを、`/contact` の URL に出さずに渡す（specs/006-contact の FR-016）。
 * 同じタブの中だけで読める `sessionStorage` に置く。使えないブラウザでは渡さず、対象のページは
 * 「職務経歴書」とだけ分かる
 */
const KEY = 'contact-resume-page';

export const rememberResumePage = (path: string) => {
  try {
    sessionStorage.setItem(KEY, path);
  } catch {
    // 保存を拒むブラウザでも、問い合わせ画面へは進める
  }
};

let taken: string | null | undefined;

/**
 * 入口が置いた経路を受け取り、置き場から消す。残すと、次に別の職務経歴書から来たときに取り違える。
 * 同じ画面の中では同じ値を返す。入口は画面を読み込み直すので、次に来たときは読み直す
 */
export const takeResumePage = (): string | null => {
  if (taken === undefined) {
    try {
      taken = sessionStorage.getItem(KEY);
      sessionStorage.removeItem(KEY);
    } catch {
      taken = null;
    }
  }
  return taken;
};
