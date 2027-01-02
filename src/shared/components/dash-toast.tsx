'use client';

import { Toast } from '@base-ui/react/toast';
import { useCallback, useEffect, type ReactNode } from 'react';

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

/** 知らせを出す関数を返す */
export const useNotify = () => {
  const { add } = Toast.useToastManager();
  return useCallback((title: string) => void add({ id: TOAST_ID, title }), [add]);
};

/** `useActionState` の結果が `saved` になるたびに知らせる */
export const useNotifySaved = (result: { status: string } | null, message: string) => {
  const notify = useNotify();
  useEffect(() => {
    if (result?.status === 'saved') notify(message);
  }, [result, message, notify]);
};
