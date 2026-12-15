/*
 * トップのカードと詳細ページのつなぎ（#410 の案 B-1、試し）。押したカードから開き、押したカードへ
 * 閉じて戻る。押したカード、または戻ってきた先のカードの外枠・画像・題に、ページを移る間だけ共有の
 * 名前を付ける。詳細ページの側の名前と動きは detail-transition.css にある。
 *
 * トップと詳細ページの両方に置き、1 つの文書で 1 回だけ登録する。「トップへ戻る」（`<Link>`）は
 * ページを読み直さないので、詳細ページで登録したものが、戻った後のトップでも働く。
 * 開く（open）と閉じる（back）は、移る前と後の URL で決める。カードの外枠は CardFrame の
 * `.isolate`。試しのあいだはこの選び方で当てる
 */
function install() {
  const flag = '__detailTransition';
  const w = window as unknown as Record<string, unknown>;
  if (w[flag]) return;
  w[flag] = true;

  const TOP = '/';
  const CARD = '.top-field a.isolate';
  const BACK_LINK = '.vt-page a[href="/"]';
  const isDetail = (path: string) => path.startsWith('/projects/');
  const pathOf = (url: string | null | undefined) => (url ? new URL(url, location.href).pathname : null);
  const scrollKey = (path: string) => `vt-scroll:${path}`;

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
    path ? ([...document.querySelectorAll<HTMLElement>(CARD)].find((card) => card.getAttribute('href') === path) ?? null) : null;

  let pressed: HTMLElement | null = null;
  let bypass = false;
  document.addEventListener(
    'click',
    (event) => {
      const target = event.target as Element | null;
      pressed = target?.closest<HTMLElement>(CARD) ?? null;
      // カードを押したときの位置を覚え、戻ったときにその位置でトップを見せる
      if (pressed) sessionStorage.setItem(scrollKey(pressed.getAttribute('href') ?? ''), String(scrollY));

      // 詳細の「トップへ戻る」：同じ文書の中の切り替えで包み、押したカードへ閉じる
      const link = target?.closest<HTMLAnchorElement>(BACK_LINK);
      if (!link || bypass) return;
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const from = location.pathname;
      event.preventDefault();
      event.stopPropagation();
      document.startViewTransition({
        types: ['back'],
        update: () =>
          new Promise<void>((resolve) => {
            bypass = true;
            link.click();
            bypass = false;
            const started = performance.now();
            const wait = () => {
              const card = location.pathname === TOP ? cardFor(from) : null;
              if (card) {
                const y = Number(sessionStorage.getItem(scrollKey(from)));
                if (Number.isFinite(y)) scrollTo(0, y);
                nameCard(card);
                resolve();
              } else if (performance.now() - started > 3000) {
                resolve();
              } else {
                setTimeout(wait, 16);
              }
            };
            // 切り替えの更新の間は描画が止まり requestAnimationFrame が来ないので、時間で待つ
            setTimeout(wait, 16);
          }),
      }).finished.finally(clear);
    },
    true,
  );

  // ページを移る前：トップから詳細へは、押したカードから開く。詳細からトップへは、詳細の側の名前を CSS が付ける
  window.addEventListener('pageswap', (event) => {
    if (!event.viewTransition) return;
    const here = location.pathname;
    const to = pathOf(event.activation?.entry?.url);
    const card = pressed;
    pressed = null;
    if (here === TOP && to && isDetail(to) && card?.getAttribute('href') === to) {
      nameCard(card);
      event.viewTransition.types.add('open');
    } else if (isDetail(here) && to === TOP) {
      event.viewTransition.types.add('back');
    } else {
      event.viewTransition.skipTransition();
    }
  });
  // ページを移った後：動きの種類を決め、トップへ戻ったときは来た先のカードへ閉じる
  window.addEventListener('pagereveal', (event) => {
    if (!event.viewTransition) return;
    const here = location.pathname;
    const from = pathOf(navigation.activation?.from?.url);
    if (isDetail(here) && from === TOP) {
      event.viewTransition.types.add('open');
      return;
    }
    const card = here === TOP && from && isDetail(from) ? cardFor(from) : null;
    if (!card) {
      event.viewTransition.skipTransition();
      return;
    }
    nameCard(card);
    event.viewTransition.types.add('back');
    event.viewTransition.finished.then(clear);
  });
}

export const DetailTransition = () => (
  // 移った先のページの描画の前に動かすため、ページの中に置く。中身はこのファイルの関数だけ
  <script dangerouslySetInnerHTML={{ __html: `(${install.toString()})()` }} />
);
