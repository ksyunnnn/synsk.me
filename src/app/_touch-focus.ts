import { DEG_PER_PX, EDGE_BAND, blurAt } from '@/app/_top/unfocus-model';

/*
 * 視界の膜（unfocus.tsx と view-film.tsx）を、触れたものの所だけ開ける。動きは _touch-glass.css が持つ
 */

/** 膜に開ける穴のマスク（mask-image の値）。contact.css の .ct-film も同じ形を持つ */
export const TOUCH_HOLE =
  'radial-gradient(var(--touch-rx) var(--touch-ry) at var(--touch-x) var(--touch-y), rgb(0 0 0 / var(--touch-hole)) 55%, #000 100%)';

/** 字がぼけて見える境（px） */
const VISIBLE_BLUR = 0.5;
const films = () => [
  ...document.querySelectorAll<HTMLElement>('.top-unfocus[data-touchable], .ct-film'),
];
const px = (film: HTMLElement, name: string) => parseFloat(film.style.getPropertyValue(name)) || 0;

const isBlurredBy = (film: HTMLElement, x: number, y: number) => {
  const [w, h] = [document.documentElement.clientWidth, window.innerHeight];
  if (film.matches('.ct-film')) {
    const [rx, ry] = [px(film, '--see-rx'), px(film, '--see-ry')];
    return Math.hypot((x - px(film, '--see-x')) / rx, (y - px(film, '--see-y')) / ry) > 0.85;
  }
  // about.css と activities.css が、ぼけを残さない範囲
  if (film.dataset.touchable === 'sides' && w >= 976 && Math.abs(x - w / 2) < 400 && y > 160)
    return false;
  if (film.dataset.touchable === 'edges' && y > h * 0.18 && y < h * 0.82) return false;
  const lens = Math.hypot(
    (x - w / 2 - px(film, '--lens-shift')) / px(film, '--lens-rx'),
    (y - px(film, '--lens-cy')) / px(film, '--lens-ry'),
  );
  const strength = px(film, '--blur-k');
  const angle = Math.hypot(x - w / 2, y - px(film, '--lens-y')) * DEG_PER_PX;
  const band = film.querySelector<HTMLElement>('[data-edge="bottom"]');
  return (
    (lens > 1 && px(film, '--lens-blur') * px(film, '--lens-k') > VISIBLE_BLUR) ||
    blurAt(angle, 1) * strength > VISIBLE_BLUR ||
    (band?.style.display !== 'none' && y > h - EDGE_BAND / 2)
  );
};

/** 触れたものの文字まで、視界の膜がぼかしているか。ナビとフッターの文字は膜より手前にあり、ぼけない */
export const isBlurredAt = (target: Element) => {
  if (!target.closest('main')) return false;
  const box = target.getBoundingClientRect();
  const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
  return films().some((film) => isBlurredBy(film, x, y));
};

/** 触れたものに視界のピントを合わせる。`null` なら元へ戻す。`isFollowing` は、スクロールに遅れずに付いていくとき */
export const focusFilmsOn = (target: Element | null, isFollowing = false) => {
  films().forEach((film) => {
    if (!target) {
      film.dataset.touch = 'close';
      film.style.setProperty('--touch-hole', '1');
      return;
    }
    const box = target.getBoundingClientRect();
    const isOpen = film.style.getPropertyValue('--touch-hole') === '0';
    film.dataset.touch = isOpen && !isFollowing ? 'move' : 'open';
    const set = (name: string, value: number) => film.style.setProperty(name, `${value}px`);
    set('--touch-x', box.left + box.width / 2);
    set('--touch-y', box.top + box.height / 2);
    set('--touch-rx', box.width * 0.6 + 70);
    set('--touch-ry', box.height * 0.6 + 50);
    film.style.setProperty('--touch-hole', '0');
  });
};
