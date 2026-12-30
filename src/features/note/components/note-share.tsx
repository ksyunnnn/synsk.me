'use client';

import { useRef, useState } from 'react';
import { Menu } from '@base-ui/react/menu';
import { CheckIcon } from '@phosphor-icons/react/dist/csr/Check';
import { DotsThreeIcon } from '@phosphor-icons/react/dist/csr/DotsThree';
import { LinkSimpleIcon } from '@phosphor-icons/react/dist/csr/LinkSimple';
import { XLogoIcon } from '@phosphor-icons/react/dist/csr/XLogo';

const ITEM =
  'flex min-h-12 cursor-pointer items-center gap-[12px] px-inset text-body-sm text-text-secondary outline-none data-highlighted:text-text focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus';

/** 共有のメニュー。記事を X に送るリンクと、URL のコピーを、⋯ のボタンにまとめる */
export const NoteShare = ({ title, url }: { title: string; url: string }) => {
  /** メニューを置く所。`body` の直下に出すと、このページの書体が効かない */
  const container = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState<'done' | 'failed' | null>(null);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied('done');
    } catch {
      setCopied('failed');
    }
  };

  return (
    <div ref={container}>
      <Menu.Root modal={false} onOpenChange={(isOpen) => isOpen && setCopied(null)}>
        {/* アイコンの右端を、本文の列の右端に揃える */}
        <Menu.Trigger
          aria-label="共有"
          className="-mr-[12px] flex size-12 cursor-pointer items-center justify-center text-text-secondary hover:text-text focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
        >
          <DotsThreeIcon size={24} aria-hidden />
        </Menu.Trigger>
        <Menu.Portal container={container}>
          <Menu.Positioner align="end" alignOffset={12} className="z-20">
            <Menu.Popup className="rounded-paper min-w-[176px] bg-surface-secondary outline-none">
              <Menu.LinkItem
                href={`https://x.com/intent/post?${new URLSearchParams({ text: title, url })}`}
                target="_blank"
                rel="noopener noreferrer"
                closeOnClick
                className={ITEM}
              >
                <XLogoIcon size={16} aria-hidden />
                Twitter で共有
              </Menu.LinkItem>
              {/* 結果を見せるため、押してもメニューを閉じない */}
              <Menu.Item closeOnClick={false} onClick={copy} className={ITEM}>
                {copied === 'done' ? (
                  <CheckIcon size={16} aria-hidden />
                ) : (
                  <LinkSimpleIcon size={16} aria-hidden />
                )}
                <span aria-live="polite">
                  {copied === 'done'
                    ? 'コピーしました'
                    : copied === 'failed'
                      ? 'コピーできませんでした'
                      : 'URL をコピー'}
                </span>
              </Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </div>
  );
};
