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

/** 履歴の項目に残すときの名前 */
const STATE_KEY = 'contactResumePage';

const readKept = (): string | null => {
  const value: unknown = window.history.state?.[STATE_KEY];
  return typeof value === 'string' ? value : null;
};

let taken: string | null | undefined;

/**
 * 入口が置いた経路を受け取り、置き場から消す。残すと、次に別の職務経歴書から来たときに取り違える。
 * 画面を読み込み直したときは、履歴の項目に残した経路（`keepResumePage`）を使う。同じ画面の中では
 * 同じ値を返す。入口は画面を読み込み直すので、次に来たときは読み直す
 */
export const takeResumePage = (): string | null => {
  if (taken === undefined) {
    taken = readKept();
    try {
      taken ??= sessionStorage.getItem(KEY);
      sessionStorage.removeItem(KEY);
    } catch {
      // 読むのを拒むブラウザでは、職務経歴書から来たことだけが分かる
    }
  }
  return taken;
};

/**
 * 受け取った経路を、読み込み直しても残るように、開いている履歴の項目に書く。履歴の項目は画面を開く
 * たびに分かれるので、別の職務経歴書と取り違えない。ページの中のリンクは新しい項目を作るので、
 * そこにも書く。`useSyncExternalStore` の subscribe に渡す
 */
export const keepResumePage = () => {
  const keep = () => {
    const page = takeResumePage();
    if (page === null || readKept() === page) return;
    window.history.replaceState({ ...window.history.state, [STATE_KEY]: page }, '');
  };
  keep();
  window.addEventListener('hashchange', keep);
  return () => window.removeEventListener('hashchange', keep);
};
