'use client';

import { useEffect, useRef } from 'react';

/**
 * 訪れた人の視界。画面に 1 枚だけ重ねるぼけの膜で、欄を選ぶとピントがそこへ移る。
 * 必須の欄がそろうと、視界が「送る」まで広がる。ピントを合わせる箱は `data-see`、「送る」は `data-see="send"`
 */
export const ViewFilm = ({ ready }: { ready: boolean }) => {
  const film = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = film.current;
    if (!layer) return;
    let frame = 0;
    const place = () => {
      frame = 0;
      const [w, h] = [document.documentElement.clientWidth, window.innerHeight];
      const focused = document.activeElement?.closest<HTMLElement>('[data-see]');
      const send = document.querySelector('[data-see="send"]');
      const boxes = focused
        ? [focused, ...(ready && send ? [send] : [])].map((el) => el.getBoundingClientRect())
        : [];
      const set = (name: string, px: number) =>
        layer.style.setProperty(name, `${Math.round(px)}px`);
      if (boxes.length === 0) {
        set('--see-x', w / 2);
        set('--see-y', h / 2);
        set('--see-rx', Math.max(w * 0.68, 420));
        set('--see-ry', h * 0.62);
      } else {
        const left = Math.min(...boxes.map((box) => box.left));
        const right = Math.max(...boxes.map((box) => box.right));
        const top = Math.min(...boxes.map((box) => box.top));
        const bottom = Math.max(...boxes.map((box) => box.bottom));
        set('--see-x', (left + right) / 2);
        set('--see-y', (top + bottom) / 2);
        // 楕円の内側 70% がはっきりした範囲（contact.css）。箱の角まで入る大きさにする
        set('--see-rx', (right - left) * 0.5 * 1.95 + 50);
        set('--see-ry', (bottom - top) * 0.5 * 1.95 + 50);
      }
      layer.dataset.at = focused ? 'hand' : 'rest';
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(place);
    };
    let timer = 0;
    // 視線が移る間だけゆっくり動かす。スクロールの間は、欄に遅れずに付いていく
    const move = () => {
      layer.dataset.moving = '';
      window.clearTimeout(timer);
      timer = window.setTimeout(() => delete layer.dataset.moving, 700);
      request();
    };
    move();
    document.addEventListener('focusin', move);
    document.addEventListener('focusout', move);
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    const sizes = new ResizeObserver(request);
    sizes.observe(document.body);
    return () => {
      document.removeEventListener('focusin', move);
      document.removeEventListener('focusout', move);
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
      sizes.disconnect();
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [ready]);

  return (
    <div
      ref={film}
      aria-hidden
      className="ct-film pointer-events-none fixed inset-x-0 top-0 h-lvh"
    />
  );
};
