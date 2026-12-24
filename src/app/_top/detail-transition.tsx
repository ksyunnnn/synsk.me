/*
 * トップのカードと詳細ページ（実績・note）のつなぎ。押したカードから開き、押したカードへ閉じて戻る。押したカード、
 * または戻ってきた先のカードの外枠・画像・題に、ページを移る間だけ共有の名前を付ける。詳細ページの側の名前と動きは
 * detail-transition.css にある。動きはブラウザのページ切り替えの動き（cross-document view transition）で出す。
 *
 * 閉じる動きは、カードから開いた詳細ページからだけ出す。カードから開いたことは、履歴の項目の鍵
 * （`navigation.currentEntry.key`）に結びつけて `sessionStorage` に残す。直接開いた・カード以外から開いた詳細
 * ページからは、ふつうに移る。カードから開いた詳細ページの「トップへ戻る」は、ひとつ前の履歴（そのカードのある
 * トップ）へ戻る。閉じる動きとスクロールの位置は、ブラウザの「戻る」と同じ仕組みで出る。
 *
 * 動きの間は、押した所がどこでも <html> を押したことになる。ブラウザが、動かしている要素を押せなくするため
 * （https://www.w3.org/TR/css-view-transitions-1/ ）。動きの間に押されたら動きを終わらせ、その位置のリンクを押し直す。
 *
 * Navigation API と、切り替えの種類（ViewTransition の types）が無いブラウザでは、動きを出さない。
 * トップと詳細ページの両方に置き、1 つの文書で 1 回だけ登録する。
 */
function install() {
  const flag = '__detailTransition';
  const w = window as unknown as Record<string, unknown>;
  if (w[flag]) return;
  w[flag] = true;

  const TOP = '/';
  /** カードの外枠（CardFrame の data-top-card） */
  const CARD = '.top-field [data-top-card]';
  /** 「トップへ戻る」（BackToTopLink の data-back-to-top） */
  const BACK_LINK = '[data-back-to-top]';
  const isDetail = (path: string) => path.startsWith('/projects/') || path.startsWith('/notes/');
  const supported =
    'navigation' in window &&
    typeof ViewTransition !== 'undefined' &&
    'types' in ViewTransition.prototype;
  /** カードから開いた詳細ページの履歴の項目に、そのカードの行き先を結びつける */
  const OPENING = 'vt-opening';
  const originKey = (entryKey: string | undefined) => `vt-card:${entryKey ?? ''}`;
  const cardOrigin = (entryKey: string | undefined) =>
    entryKey ? sessionStorage.getItem(originKey(entryKey)) : null;
  const pathOf = (url: string | null | undefined) =>
    url ? new URL(url, location.href).pathname : null;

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
  const cardFor = (path: string | null) =>
    path
      ? ([...document.querySelectorAll<HTMLElement>(CARD)].find(
          (card) => card.getAttribute('href') === path && card.offsetParent !== null,
        ) ?? null)
      : null;

  /** 移った先のページで出している動き。終わったら null に戻す */
  let running: ViewTransition | null = null;
  const linkAt = ({ clientX, clientY }: MouseEvent) =>
    document.elementFromPoint(clientX, clientY)?.closest('a, button') ?? null;
  /** 動きの間に押し始めたときの、その動きと位置。離すまでに動きが終わることがあるので、押し始めで決める */
  let caught: { transition: ViewTransition; down: PointerEvent } | null = null;
  document.addEventListener(
    'pointerdown',
    (event) => {
      caught = running && { transition: running, down: event };
    },
    true,
  );
  // 動きの間に押されたとき：動きを終わらせ、同じ位置にあるリンクを、同じ修飾キーで押し直す
  document.addEventListener(
    'click',
    (event) => {
      if (!caught || event.target !== document.documentElement) return;
      const { transition, down } = caught;
      caught = null;
      event.stopImmediatePropagation();
      transition.skipTransition();
      transition.finished.then(() => {
        const link = linkAt(event);
        // 押した所と離した所が違うリンクなら、ふつうのクリックと同じく何もしない
        if (link !== linkAt(down)) return;
        const { clientX, clientY, ctrlKey, metaKey, shiftKey, altKey } = event;
        link?.dispatchEvent(
          new MouseEvent('click', {
            bubbles: true,
            cancelable: true,
            composed: true,
            view: window,
            clientX,
            clientY,
            ctrlKey,
            metaKey,
            shiftKey,
            altKey,
          }),
        );
      });
    },
    true,
  );

  let pressed: HTMLElement | null = null;
  document.addEventListener(
    'click',
    (event) => {
      const target = event.target as Element | null;
      pressed = target?.closest<HTMLElement>(CARD) ?? null;

      // カードから開いた詳細ページの「トップへ戻る」：ひとつ前の履歴（そのカードのあるトップ）へ戻る
      if (!target?.closest(BACK_LINK) || !supported) return;
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return;
      const current = navigation.currentEntry;
      const previous = current ? navigation.entries()[current.index - 1] : undefined;
      if (!cardOrigin(current?.key) || pathOf(previous?.url) !== TOP) return;
      event.preventDefault();
      event.stopPropagation();
      navigation.back();
    },
    true,
  );

  // ページを移る前：トップから詳細へは、押したカードから開く。詳細からトップへは、詳細の側の名前を CSS が付ける
  window.addEventListener('pageswap', (event) => {
    const card = pressed;
    pressed = null;
    if (!supported) {
      event.viewTransition?.skipTransition();
      return;
    }
    const here = location.pathname;
    const to = pathOf(event.activation?.entry?.url);
    const opening =
      here === TOP && to !== null && isDetail(to) && card?.getAttribute('href') === to;
    if (opening) sessionStorage.setItem(OPENING, to);
    if (!event.viewTransition) return;
    if (opening && card) {
      nameCard(card);
      event.viewTransition.types.add('open');
    } else if (isDetail(here) && to === TOP && cardOrigin(navigation.currentEntry?.key)) {
      event.viewTransition.types.add('back');
    } else {
      event.viewTransition.skipTransition();
    }
  });
  // ページを移った後：動きの種類を決め、トップへ戻ったときは来た先のカードへ閉じる
  window.addEventListener('pagereveal', (event) => {
    if (!supported) {
      event.viewTransition?.skipTransition();
      return;
    }
    const here = location.pathname;
    // カードを押して移ってきた詳細ページなら、今の履歴の項目にそのカードを結びつける
    const opening = sessionStorage.getItem(OPENING);
    sessionStorage.removeItem(OPENING);
    const fromCard = opening === here && isDetail(here);
    if (fromCard) sessionStorage.setItem(originKey(navigation.currentEntry?.key), here);
    const transition = event.viewTransition;
    if (!transition) return;
    running = transition;
    transition.finished.finally(() => {
      if (running === transition) running = null;
    });
    if (fromCard) {
      transition.types.add('open');
      return;
    }
    // トップへ戻ったとき：来た項目がカードから開いたものなら、そのカードへ閉じる
    const card = here === TOP ? cardFor(cardOrigin(navigation.activation?.from?.key)) : null;
    if (!card) {
      transition.skipTransition();
      return;
    }
    nameCard(card);
    transition.types.add('back');
    transition.finished.then(clear);
  });
}

export const DetailTransition = () => (
  // 移った先のページの描画の前に名前を付けるため（pagereveal）、ページの中の <script> として置く。
  // 中身はこのファイルの関数だけで、外の値を読まない
  <script dangerouslySetInnerHTML={{ __html: `(${install.toString()})()` }} />
);
