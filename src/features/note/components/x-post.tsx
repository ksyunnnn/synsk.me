'use client';

import { useEffect, useRef, useState } from 'react';
import { LinkCard } from '@/features/note/components/link-card';

/**
 * X の投稿を、X の公式の部品で埋め込む（specs/003-note/research.md の R13）。
 *
 * - 画面に近づくまで、X のスクリプトも投稿も読まない。投稿を載せない note は X へ通信しない
 * - 出るまでと、出せないとき（消えた投稿・通信の失敗・JavaScript なし）は、URL のリンクを出す
 * - `dnt` で、表示を X のおすすめと広告に使わせない
 *   （https://docs.x.com/x-for-websites/embedded-posts/guides/embedded-tweet-parameter-reference ）
 */

type Widgets = {
  createTweet: (
    id: string,
    target: HTMLElement,
    options: { align: 'center'; dnt: true; lang: 'ja'; theme: 'light' },
  ) => Promise<HTMLElement | undefined>;
};
type Twttr = { widgets?: Widgets; _e?: (() => void)[]; ready?: (callback: () => void) => void };

declare global {
  interface Window {
    twttr?: Twttr;
  }
}

const SCRIPT_URL = 'https://platform.x.com/widgets.js';

/** 読み始める、画面の端からの距離。読む人が着く前に高さを決め、読んでいる行を動かさない */
const LOAD_MARGIN = '1000px';

let widgets: Promise<Widgets> | null = null;

/**
 * スクリプトを 1 度だけ読む。失敗は覚えず、次の投稿で読み直す。`_e` と `ready` は、読み終わる前の
 * 登録を受ける公式の形
 * （https://docs.x.com/x-for-websites/javascript-api/guides/set-up-x-for-websites ）
 */
const loadWidgets = (): Promise<Widgets> => {
  widgets ??= new Promise<Widgets>((resolve, reject) => {
    const queue: (() => void)[] = [];
    const twttr: Twttr = (window.twttr ??= {
      _e: queue,
      ready: (callback) => queue.push(callback),
    });
    twttr.ready?.(() => {
      const loaded = window.twttr?.widgets;
      if (loaded) resolve(loaded);
      else reject(new Error('X の部品がありません'));
    });
    const script = document.createElement('script');
    script.src = SCRIPT_URL;
    script.async = true;
    script.onerror = () => {
      script.remove();
      reject(new Error('X のスクリプトを読めませんでした'));
    };
    document.head.appendChild(script);
  }).catch((error: unknown) => {
    widgets = null;
    throw error;
  });
  return widgets;
};

export const XPost = ({ id, url }: { id: string; url: string }) => {
  const frame = useRef<HTMLDivElement>(null);
  const [shownId, setShownId] = useState<string | null>(null);

  useEffect(() => {
    const parent = frame.current;
    if (!parent) return;
    // X の部品が書き込む箱は、React が描かない要素にする
    const target = document.createElement('div');
    parent.appendChild(target);
    let isActive = true;

    const show = async () => {
      try {
        const loaded = await loadWidgets();
        if (!isActive) return;
        // `createTweet` は `this` を使うため、取り出して呼ばない
        const post = await loaded.createTweet(id, target, {
          align: 'center',
          dnt: true,
          lang: 'ja',
          theme: 'light',
        });
        if (isActive && post) setShownId(id);
      } catch {
        // 出せなければ、リンクのまま残す
      }
    };
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        void show();
      },
      { rootMargin: LOAD_MARGIN },
    );
    observer.observe(parent);
    return () => {
      isActive = false;
      observer.disconnect();
      target.remove();
    };
  }, [id]);

  return (
    <div ref={frame} data-x-post>
      {shownId !== id && <LinkCard url={url} />}
    </div>
  );
};
