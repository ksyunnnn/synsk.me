/*
 * トップのカードと詳細ページのつなぎ（#410 の案 B-1、試し）。押したカード、または戻ってきた先の
 * カードの外枠・画像・題に、ページを移る間だけ共有の名前を付ける。詳細ページの側の名前と動きは
 * detail-transition.css にある。戻ってきたトップは描画の前に名前が要るので、ページの中の
 * スクリプトとして置く。カードの外枠は CardFrame の `.isolate`。試しのあいだはこの選び方で当てる
 */
function install() {
  const CARD = '.top-field a.isolate';
  const named: HTMLElement[] = [];
  const clear = () => {
    named.splice(0).forEach((element) => {
      element.style.viewTransitionName = '';
    });
  };
  const name = (element: HTMLElement | null, value: string) => {
    if (!element) return;
    element.style.viewTransitionName = value;
    named.push(element);
  };
  /** カードの中で、いちばん大きい字の葉の要素を題とみなす */
  const titleOf = (card: HTMLElement) => {
    let best: HTMLElement | null = null;
    let size = 0;
    card.querySelectorAll<HTMLElement>('*').forEach((element) => {
      if (element.children.length > 0 || !element.textContent?.trim()) return;
      const s = parseFloat(getComputedStyle(element).fontSize);
      if (s > size) {
        best = element;
        size = s;
      }
    });
    return best;
  };
  const nameCard = (card: HTMLElement) => {
    clear();
    name(card, 'vt-window');
    name(card.querySelector<HTMLElement>('img'), 'vt-image');
    name(titleOf(card), 'vt-title');
  };
  const cardFor = (url: string | null | undefined) => {
    if (!url) return null;
    const path = new URL(url).pathname;
    return [...document.querySelectorAll<HTMLElement>(CARD)].find((card) => card.getAttribute('href') === path) ?? null;
  };

  let pressed: HTMLElement | null = null;
  document.addEventListener(
    'click',
    (event) => {
      pressed = (event.target as Element | null)?.closest<HTMLElement>(CARD) ?? null;
    },
    true,
  );
  // 詳細へ移る：押したカードから開く。カード以外のリンクでは動きを出さない
  window.addEventListener('pageswap', (event) => {
    if (!event.viewTransition) return;
    const card = pressed;
    pressed = null;
    if (!card || card.getAttribute('href') !== new URL(event.activation?.entry?.url ?? location.href).pathname) {
      event.viewTransition.skipTransition();
      return;
    }
    nameCard(card);
  });
  // 詳細から戻る：来た先のカードへ閉じる
  window.addEventListener('pagereveal', (event) => {
    if (!event.viewTransition) return;
    const card = cardFor(navigation.activation?.from?.url);
    if (!card) {
      event.viewTransition.skipTransition();
      return;
    }
    nameCard(card);
    event.viewTransition.finished.then(clear);
  });
}

export const DetailTransition = () => (
  // 戻ってきたページの描画の前に動かすため、ページの中に置く。中身はこのファイルの関数だけ
  <script dangerouslySetInnerHTML={{ __html: `(${install.toString()})()` }} />
);
