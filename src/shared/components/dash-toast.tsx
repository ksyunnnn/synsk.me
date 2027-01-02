'use client';

import { Toast } from '@base-ui/react/toast';
import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';

/**
 * 管理画面で、画面を移らない操作の結果を知らせる Toast。消えるまでの時間・読み上げ・フォーカスの
 * 扱いは Base UI の Toast に任せる（https://base-ui.com/react/components/toast ）。
 * 別の画面へ移る操作の結果は、移った先の画面の `SavedNotice` が知らせる
 */

/** 知らせはいつも 1 つ。同じ id で足すと、Base UI が文言を差し替え、消えるまでの時間を数え直す */
const TOAST_ID = 'dash';

export const DashToastProvider = ({ children }: { children: ReactNode }) => (
  <Toast.Provider>
    {children}
    <Toast.Portal className="palette-dash">
      <Toast.Viewport
        aria-label="知らせ"
        className="fixed top-4 left-1/2 z-50 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 outline-none"
      >
        <ToastList />
      </Toast.Viewport>
    </Toast.Portal>
  </Toast.Provider>
);

const ToastList = () =>
  Toast.useToastManager().toasts.map((toast) => (
    <Toast.Root
      key={toast.id}
      toast={toast}
      swipeDirection="up"
      className="rounded-full bg-dash-text px-5 py-2 text-dash-small text-dash-surface shadow-lg transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dash-focus data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 motion-reduce:transition-none"
    >
      <Toast.Title render={<p />} />
    </Toast.Root>
  ));

/**
 * 操作の後にフォーカスが失われていたら、その区画の見出しへ移す。送っている間に押せなくしたボタンや、
 * 描き直しで消えたボタンからは、フォーカスが落ちるため（WCAG 2.2 SC 2.4.3）。利用者がほかの場所へ
 * 移していれば動かさない
 */
const recoverFocus = (within: Element | null) => {
  if (document.activeElement && document.activeElement !== document.body) return;
  const heading = within?.closest('section')?.querySelector<HTMLElement>('h2');
  if (!heading) return;
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
};

/** 知らせを出す関数を返す。`within` に操作した要素を渡すと、失われたフォーカスをその区画へ戻す */
export const useNotify = () => {
  const { add } = Toast.useToastManager();
  return useCallback(
    (title: string, within: Element | null = null) => {
      add({ id: TOAST_ID, title });
      recoverFocus(within);
    },
    [add],
  );
};

/**
 * `useActionState` の結果が `saved` になるたびに知らせる。同じ結果では 1 度だけ知らせる。画面を離れて
 * 戻ると、ルーターが隠して残していた画面の effect が、同じ結果のまま再び走るため
 */
export const useNotifySaved = (
  result: { status: string } | null,
  message: string,
  within: RefObject<Element | null>,
) => {
  const notify = useNotify();
  const notified = useRef<typeof result>(null);
  useEffect(() => {
    if (result === notified.current) return;
    notified.current = result;
    if (result?.status === 'saved') notify(message, within.current);
  }, [result, message, notify, within]);
};

/**
 * 2 つの操作の結果のうち、後に届いたほうを返す。同じ区画の操作が成功したときに、別の操作の前の
 * 誤りを残さない
 */
export const useLatestResult = <A, B>(a: A | null, b: B | null): A | B | null => {
  const [seen, setSeen] = useState<{ a: A | null; b: B | null; latest: A | B | null }>({
    a,
    b,
    latest: a ?? b,
  });
  if (a === seen.a && b === seen.b) return seen.latest;
  const latest = a !== seen.a ? a : b;
  setSeen({ a, b, latest });
  return latest;
};
