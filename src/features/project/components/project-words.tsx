'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/**
 * 実績の題と言葉の列（issue #519）。2 列のとき、画像の傍らに留まる位置は project-showcase.css が決める。
 * 画面より長い言葉は、終わりが見えてから留めるので、測った高さを CSS に渡す
 */
export const ProjectWords = ({ children }: { children: ReactNode }) => {
  const words = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = words.current;
    if (!element) return;
    const observer = new ResizeObserver(() =>
      element.style.setProperty('--pj-words-height', `${element.offsetHeight}px`),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={words} className="pj-beside-words">
      {children}
    </div>
  );
};
