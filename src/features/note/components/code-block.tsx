'use client';

import { useRef, useState, type ReactNode } from 'react';

/** 本文のコードの囲み。色分けはせず、コピーのボタンを添える */
export const CodeBlock = ({ children }: { children: ReactNode }) => {
  const pre = useRef<HTMLPreElement>(null);
  const [label, setLabel] = useState('コピー');

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(pre.current?.textContent?.replace(/\n$/, '') ?? '');
      setLabel('コピーしました');
    } catch {
      setLabel('コピーできませんでした');
    }
    setTimeout(() => setLabel('コピー'), 2000);
  };

  return (
    <div className="relative rounded-paper bg-surface-secondary">
      {/* 横に長い行を、キーボードでも送れるようにする */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <pre ref={pre} tabIndex={0}>
        {children}
      </pre>
      <button
        type="button"
        onClick={copy}
        className="absolute top-0 right-0 min-h-11 cursor-pointer px-inset text-label-sm text-text-secondary hover:text-text focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
      >
        <span aria-live="polite">{label}</span>
      </button>
    </div>
  );
};
