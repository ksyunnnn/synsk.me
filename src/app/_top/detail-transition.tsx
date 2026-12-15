/*
 * トップのカードと詳細ページのつなぎ（#410 の案 B-1、試し）。押したカードから開き、押したカードへ
 * 閉じて戻る。押したカード、または戻ってきた先のカードの外枠・画像・題に、ページを移る間だけ共有の
 * 名前を付ける。詳細ページの側の名前と動きは detail-transition.css にある。
 *
 * 閉じる動きは、カードから開いた詳細ページの履歴の項目からだけ出す。直接開いた詳細ページや、
 * カード以外から開いた詳細ページからは、ふつうに移る。カードから開いたことは、履歴の項目の鍵
 * （`navigation.currentEntry.key`）に結びつけて `sessionStorage` に残す。
 *
 * トップと詳細ページ（実績・note）の両方に置き、1 つの文書で 1 回だけ登録する。「トップへ戻る」
 * （`<Link>`）はページを読み直さないので、詳細ページで登録したものが、戻った後のトップでも働く。
 * 開く（open）と閉じる（back）は、移る前と後の URL で決める。Navigation API が無いブラウザでは
 * 動きを出さない。カードの外枠は CardFrame の `.isolate`。試しのあいだはこの選び方で当てる
 */
function install() {
  const flag = '__detailTransition';
  const w = window as unknown as Record<string, unknown>;
  if (w[flag]) return;
  w[flag] = true;

  const TOP = '/';
  const CARD = '.top-field a.isolate';
  const BACK_LINK = '.vt-page a[href="/"]';
  const isDetail = (path: string) => path.startsWith('/projects/') || path.startsWith('/notes/');
  const supported = 'navigation' in window && typeof document.startViewTransition === 'function';
  /** カードから開いた詳細ページの履歴の項目に、そのカードの行き先を結びつける */
  const OPENING = 'vt-opening';
  const originKey = (entryKey: string | undefined) => `vt-card:${entryKey ?? ''}`;
  const cardOrigin = (entryKey: string | undefined) => (entryKey ? sessionStorage.getItem(originKey(entryKey)) : null);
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
      if (!link || bypass || !supported) return;
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      // カードから開いた詳細ページでなければ、手を出さずにふつうに移る
      const from = cardOrigin(navigation.currentEntry?.key);
      if (!from) return;
      // 戻った先のトップで、開いた瞬間のぼけ（motion.css の top-arrive）を出さない
      document.documentElement.dataset.vtBack = '';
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
    const card = pressed;
    pressed = null;
    if (!supported) {
      event.viewTransition?.skipTransition();
      return;
    }
    const here = location.pathname;
    const to = pathOf(event.activation?.entry?.url);
    const opening = here === TOP && to !== null && isDetail(to) && card?.getAttribute('href') === to;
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
    if (!event.viewTransition) return;
    if (fromCard) {
      event.viewTransition.types.add('open');
      return;
    }
    // トップへ戻ったとき：来た項目がカードから開いたものなら、そのカードへ閉じる
    const card = here === TOP ? cardFor(cardOrigin(navigation.activation?.from?.key)) : null;
    if (!card) {
      event.viewTransition.skipTransition();
      return;
    }
    document.documentElement.dataset.vtBack = '';
    nameCard(card);
    event.viewTransition.types.add('back');
    event.viewTransition.finished.then(clear);
  });
}

export const DetailTransition = () => (
  // 移った先のページの描画の前に動かすため、ページの中に置く。中身はこのファイルの関数だけ
  <script dangerouslySetInnerHTML={{ __html: `(${install.toString()})()` }} />
);
