'use client';

import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * 管理画面の操作の結果の知らせ（「保存しました」など）。画面が URL の印（`?saved=1` など）を
 * 見て出す。
 *
 * - 出たときに、知らせへフォーカスを移す。保存に成功するとフォームが描き直され、フォーカスが
 *   画面の外へ落ちるため（HIG の Feedback、WCAG 2.2 SC 4.1.3・SC 2.4.3）
 * - 同じ画面で次にフォームを送ったら消す。次の送信の結果と並んで、古い知らせが残らないように
 *   する
 * - `flags` に渡した印を、出した後に URL から外す。再読み込みで同じ知らせを出さない。外すのは、
 *   同じ描画のほかの部品の effect が印を読み終えた後にする。note の `?saved=1` は、書きかけを
 *   消す合図を兼ねるため（src/features/note/components/draft-retention.tsx）
 * - `floating` は、画面の上の端に重ねて出す。内容を隠すので、一定の時間が過ぎるか、次に入力するか、
 *   別の知らせを重ねて出すと消す。操作の結果は画面の状態にも出ているものに限る
 *
 * 同じ経路へ続けて移る画面（編集の画面の保存）は、呼び手が保存のたびに変わる `key` を渡し、
 * 知らせを置き直す
 */
const FLOATING =
  'pointer-events-none fixed top-4 left-1/2 z-40 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-full bg-dash-text px-5 py-2 text-dash-small text-dash-surface shadow-lg outline-none';

/** 重ねた知らせを出しておく長さ（ミリ秒） */
const FLOATING_MS = 5000;

/** 重ねた知らせを出したことを、先に出ている知らせへ伝える */
const FLOATING_SHOWN_EVENT = 'dash:floating-notice-shown';

export const SavedNotice = ({
  children,
  flags = [],
  className,
  keepScroll = false,
  floating = false,
  onHide,
}: {
  children: ReactNode;
  flags?: string[];
  className?: string;
  /**
   * フォーカスを移すときに、画面をスクロールさせない。操作した場所の近くに知らせを置く画面
   * （画面の下に固定したバーなど）で使い、作業していた位置を保つ。`floating` は、いつも保つ
   */
  keepScroll?: boolean;
  /** 画面の上の端に重ねて出す。見ている位置を変えたくない、縦に長い画面で使う */
  floating?: boolean;
  /** 消えたときに呼ぶ。知らせを出すかを、URL でなく自分の状態で持つ使い手が使う */
  onHide?: () => void;
}) => {
  const ref = useRef<HTMLParagraphElement>(null);
  const [hidden, setHidden] = useState(false);
  const flagList = flags.join('\n');
  const notifyHidden = useEffectEvent(() => onHide?.());

  useEffect(() => {
    ref.current?.focus({ preventScroll: keepScroll || floating });
  }, [keepScroll, floating]);

  useEffect(() => {
    if (flagList === '') return;
    const timer = setTimeout(() => {
      const url = new URL(window.location.href);
      for (const flag of flagList.split('\n')) url.searchParams.delete(flag);
      window.history.replaceState(window.history.state, '', url);
    });
    return () => clearTimeout(timer);
  }, [flagList]);

  useEffect(() => {
    const hide = () => {
      setHidden(true);
      notifyHidden();
    };
    document.addEventListener('submit', hide, true);
    if (!floating) return () => document.removeEventListener('submit', hide, true);
    // 自分が聞き始める前に伝え、先に出ている知らせだけを消す
    document.dispatchEvent(new Event(FLOATING_SHOWN_EVENT));
    document.addEventListener(FLOATING_SHOWN_EVENT, hide);
    document.addEventListener('input', hide, true);
    const timer = setTimeout(hide, FLOATING_MS);
    return () => {
      document.removeEventListener('submit', hide, true);
      document.removeEventListener(FLOATING_SHOWN_EVENT, hide);
      document.removeEventListener('input', hide, true);
      clearTimeout(timer);
    };
  }, [floating]);

  if (hidden) return null;
  return (
    <p ref={ref} role="status" tabIndex={-1} className={cn(floating && FLOATING, className)}>
      {children}
    </p>
  );
};
