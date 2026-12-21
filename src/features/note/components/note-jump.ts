/** 今の本文が流れ出る長さ（ms）と量（px） */
const LEAVE = { duration: 110, distance: 36, easing: 'cubic-bezier(0.4, 0, 1, 1)' };
/** 着く節の本文が流れ込む長さ（ms）と量（px）。動き出しは速く、静かに止まる */
const ARRIVE = { duration: 340, distance: 56, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' };

/** 1 画面以内の節まで、続けて動く長さ（ms） */
const GLIDE_DURATION = 400;

/** 途中の移動を打ち切る関数。続けて押されたら、前の移動を打ち切ってから始める */
let cancelCurrent: (() => void) | null = null;

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

/** 流す物：題とカバー画像・本文・本文の後。上に留まる目次の行・サイト名・ナビ・地は流さない */
const flowOf = (heading: HTMLElement) => {
  const article = heading.closest('article');
  const flow = [...(article?.querySelectorAll(':scope > header, .note-body') ?? [])];
  for (let next = article?.nextElementSibling; next; next = next.nextElementSibling) {
    flow.push(next);
  }
  return flow;
};

/** ease-out。ARRIVE の緩急に近い */
const easeOut = (t: number) => 1 - (1 - t) ** 3;

/** 見えている本文を消さずに、着く位置まで続けて動かす */
const glideTo = async (heading: HTMLElement, isCancelled: () => boolean) => {
  const margin = parseFloat(getComputedStyle(heading).scrollMarginTop) || 0;
  const from = window.scrollY;
  const distance = heading.getBoundingClientRect().top - margin;
  const start = performance.now();
  for (let t = 0; t < 1 && !isCancelled();) {
    await nextFrame();
    t = Math.min((performance.now() - start) / GLIDE_DURATION, 1);
    if (!isCancelled()) window.scrollTo(0, from + distance * easeOut(t));
  }
};

type Options = {
  heading: HTMLElement;
  /** 本文が流れ出るのと一緒に消す物（開いた目次の、押していない項目） */
  leaving: Element[];
  /** 目次を閉じ、今の節を着く節に変える。見えない間に呼ぶ */
  onSwap: () => void;
  /** 着く本文と一緒に始める動き */
  onArrive: () => Animation | null;
};

/**
 * 節へ移る。今の本文が進む向きへ少し流れ出て、着く節の本文が同じ向きに流れ込んで止まる。下の節へは上向き、
 * 上の節へは下向きに流れる。離れた節へも同じ長さで着き、途中の本文は見せない。1 画面以内の節へは、消さずに
 * 続けて動く
 */
export const jumpTo = async ({ heading, leaving, onSwap, onArrive }: Options) => {
  cancelCurrent?.();
  const running: Animation[] = [];
  let isCancelled = false;
  const cancel = () => {
    isCancelled = true;
    running.forEach((animation) => animation.cancel());
  };
  cancelCurrent = cancel;

  const flow = flowOf(heading);
  const { top } = heading.getBoundingClientRect();
  if (Math.abs(top) < window.innerHeight) {
    onSwap();
    // 開いていた目次が畳まれて、本文がずれた分を戻す
    window.scrollBy(0, heading.getBoundingClientRect().top - top);
    const extra = onArrive();
    if (extra) running.push(extra);
    await glideTo(heading, () => isCancelled);
    if (isCancelled) return;
    if (window.location.hash !== `#${heading.id}`) window.location.hash = heading.id;
    if (cancelCurrent === cancel) cancelCurrent = null;
    return;
  }

  const sign = top >= 0 ? 1 : -1;
  const leave = { duration: LEAVE.duration, easing: LEAVE.easing, fill: 'forwards' as const };
  running.push(
    ...flow.map((element) =>
      element.animate(
        [
          { transform: 'none', opacity: 1 },
          { transform: `translateY(${-sign * LEAVE.distance}px)`, opacity: 0 },
        ],
        leave,
      ),
    ),
    ...leaving.map((element) => element.animate([{ opacity: 1 }, { opacity: 0 }], leave)),
  );
  await Promise.allSettled(running.map((animation) => animation.finished));
  if (isCancelled) return;

  // 見えないまま位置だけを元に戻して移る。ずれた位置のままだと、見出しの着く高さがずれる
  const hidden = flow.map((element) =>
    element.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 1, fill: 'forwards' }),
  );
  running.forEach((animation) => animation.cancel());
  running.splice(0, running.length, ...hidden);
  onSwap();
  if (window.location.hash !== `#${heading.id}`) window.location.hash = heading.id;
  heading.scrollIntoView();
  // ルーターが次のフレームで見出しの位置に合わせ直すのを待つ
  await nextFrame();
  await nextFrame();
  if (isCancelled) return;

  const arriving = flow.map((element) =>
    element.animate(
      [
        { transform: `translateY(${sign * ARRIVE.distance}px)`, opacity: 0 },
        { opacity: 1, offset: 0.45 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: ARRIVE.duration, easing: ARRIVE.easing },
    ),
  );
  hidden.forEach((animation) => animation.cancel());
  const extra = onArrive();
  running.splice(0, running.length, ...arriving, ...(extra ? [extra] : []));
  await Promise.allSettled(running.map((animation) => animation.finished));
  if (cancelCurrent === cancel) cancelCurrent = null;
};
