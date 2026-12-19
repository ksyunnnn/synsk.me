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

export const readResumePage = (): string | null => {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
};
