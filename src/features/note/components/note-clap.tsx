'use client';

import { useState } from 'react';
import { HandsClappingIcon } from '@phosphor-icons/react/dist/csr/HandsClapping';
import { routes } from '@/shared/routes';
import { breatheView } from '@/shared/view-breath';

/** 拍手の動きの長さ（ms）。終わるまで次の拍手を受けない（note-body.css の 0.6 秒） */
const CLAP_DURATION = 600;

/** 拍手のボタンと数。押した分をすぐに足し、送れなければ戻す */
export const NoteClap = ({ slug, initialCount }: { slug: string; initialCount: number }) => {
  const [count, setCount] = useState(initialCount);
  const [isClapping, setIsClapping] = useState(false);
  const [message, setMessage] = useState('');

  const clap = async () => {
    if (isClapping) return;
    setIsClapping(true);
    breatheView();
    setMessage('');
    setCount((value) => value + 1);
    setTimeout(() => setIsClapping(false), CLAP_DURATION);

    const response = await fetch(`${routes.note(encodeURIComponent(slug))}/clap`, {
      method: 'POST',
    }).catch(() => null);
    if (response?.ok) {
      const { clapCount } = (await response.json()) as { clapCount: number };
      // 先に送った拍手の返事が、後から足した分を減らさないようにする
      setCount((value) => Math.max(value, clapCount));
      return;
    }
    setCount((value) => value - 1);
    setMessage(
      response?.status === 429
        ? '拍手が続いたので、少し間を空けてください'
        : '拍手を送れませんでした',
    );
  };

  return (
    <div className="shrink-0">
      <button
        type="button"
        onClick={clap}
        aria-disabled={isClapping}
        data-clapping={isClapping ? '' : undefined}
        className="flex min-h-12 cursor-pointer items-center gap-[12px] pr-[12px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
      >
        <HandsClappingIcon size={36} weight="thin" aria-hidden className="note-clap-hand" />
        <span className="text-body-sm text-text-secondary">拍手</span>
        <span className="note-clap-count text-label-lg tabular-nums">{count}</span>
      </button>
      <p role="status" className="text-body-sm text-text-secondary">
        {message}
      </p>
    </div>
  );
};
