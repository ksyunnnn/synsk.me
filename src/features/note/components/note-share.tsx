'use client';

import { useState } from 'react';

const ACTION =
  'flex min-h-12 cursor-pointer items-center text-text-secondary hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

/** 記事を X に送るリンクと、URL のコピー */
export const NoteShare = ({ title, url }: { title: string; url: string }) => {
  const [label, setLabel] = useState('URL をコピー');

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setLabel('コピーしました');
    } catch {
      setLabel('コピーできませんでした');
    }
    setTimeout(() => setLabel('URL をコピー'), 2000);
  };

  return (
    <div className="flex gap-stack-md text-body-sm">
      <a
        href={`https://x.com/intent/post?${new URLSearchParams({ text: title, url })}`}
        target="_blank"
        rel="noopener noreferrer"
        className={ACTION}
      >
        X で共有
      </a>
      <button type="button" onClick={copy} className={ACTION}>
        <span aria-live="polite">{label}</span>
      </button>
    </div>
  );
};
