'use client';

import { useEffect, useRef, useState } from 'react';
import { CheckIcon } from '@phosphor-icons/react/dist/csr/Check';
import { LinkSimpleIcon } from '@phosphor-icons/react/dist/csr/LinkSimple';
import { XLogoIcon } from '@phosphor-icons/react/dist/csr/XLogo';

const ACTION =
  'note-share-action flex min-h-12 cursor-pointer items-center gap-[6px] whitespace-nowrap text-text-secondary hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
/** 狭い画面で、拍手と同じ行に収めるため、アイコンを省く幅がある */
const ICON = 'shrink-0 max-[374px]:hidden';

/** コピーの結果を見せてから、点に戻すまで（ms） */
const RESULT_DURATION = 1600;

const COPY_LABEL = { idle: 'URL をコピー', done: 'コピーしました', failed: 'コピーできません' };

/**
 * 記事の共有。ふだんは 3 つの点で、押すと点がほどけ、同じ場所で 2 つの操作にピントが合う。離れると点に戻る。
 * 動きは note-body.css の note-share
 */
export const NoteShare = ({ title, url }: { title: string; url: string }) => {
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const first = useRef<HTMLAnchorElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [copy, setCopy] = useState<keyof typeof COPY_LABEL>('idle');

  const open = () => {
    setCopy('idle');
    setIsOpen(true);
  };

  useEffect(() => {
    if (!isOpen) return;
    first.current?.focus({ preventScroll: true });
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setIsOpen(false);
      requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [isOpen]);

  useEffect(() => {
    if (copy === 'idle') return;
    const timer = setTimeout(() => setIsOpen(false), RESULT_DURATION);
    return () => clearTimeout(timer);
  }, [copy]);

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopy('done');
    } catch {
      setCopy('failed');
    }
  };

  return (
    <div
      ref={root}
      data-open={isOpen ? '' : undefined}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
          setIsOpen(false);
        }
      }}
      className="note-share relative flex justify-end text-body-sm"
    >
      <button
        ref={trigger}
        type="button"
        aria-label="共有"
        aria-expanded={isOpen}
        inert={isOpen}
        onClick={open}
        className="note-share-dots absolute top-0 -right-[14px] flex size-12 cursor-pointer items-center justify-center text-text-secondary hover:text-text focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
      >
        <span />
        <span />
        <span />
      </button>
      <div
        role="group"
        aria-label="共有"
        inert={!isOpen}
        className="flex gap-stack-md max-[374px]:gap-[12px]"
      >
        <a
          ref={first}
          href={`https://x.com/intent/post?${new URLSearchParams({ text: title, url })}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => setIsOpen(false)}
          className={ACTION}
        >
          <XLogoIcon size={14} aria-hidden className={ICON} />X で共有
        </a>
        <button type="button" onClick={copyUrl} className={ACTION}>
          {copy === 'done' ? (
            <CheckIcon size={14} aria-hidden className={ICON} />
          ) : (
            <LinkSimpleIcon size={14} aria-hidden className={ICON} />
          )}
          <span aria-live="polite">{COPY_LABEL[copy]}</span>
        </button>
      </div>
    </div>
  );
};
