'use client';

import { Popover } from '@base-ui/react/popover';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';
import { FOCUS_VISIBLE } from '@/shared/components/field';
import type { MediaStorageKey } from '@/shared/domain/media';

/**
 * その実績の画像から 1 枚を選ぶ Popover。使い手は代表画像の枠と、並べる画像の欄。
 * 開閉とフォーカスの移動は Base UI の Popover に任せる
 */

/** 実績の画像の区画のボタンの見た目 */
export const MEDIA_BUTTON = cn(
  'rounded-full px-4 py-1.5 text-dash-small font-medium ring-1 ring-dash-separator hover:bg-dash-text/5 disabled:opacity-50',
  FOCUS_VISIBLE,
);

/** 画像の呼び名。その実績の画像の、足した順の番号で呼ぶ。区画の中のどこでも同じ番号にする */
export const mediaLabelOf = (mediaStorageKeys: MediaStorageKey[], storageKey: MediaStorageKey) =>
  `画像 ${mediaStorageKeys.indexOf(storageKey) + 1}`;

export const MediaPicker = ({
  trigger,
  title,
  disabled,
  options,
  currentKey = null,
  onChoose,
  finalFocus,
}: {
  /** 開くボタンの文言 */
  trigger: string;
  /** Popover の見出し */
  title: string;
  disabled: boolean;
  options: { storageKey: MediaStorageKey; label: string; url: string | undefined }[];
  /** いま選んでいる画像 */
  currentKey?: MediaStorageKey | null;
  onChoose: (storageKey: MediaStorageKey) => void;
  /** 閉じた後にフォーカスを移す先。渡さなければ、開いたボタンへ戻す */
  finalFocus?: ComponentProps<typeof Popover.Popup>['finalFocus'];
}) => (
  <Popover.Root>
    <Popover.Trigger className={MEDIA_BUTTON} disabled={disabled}>
      {trigger}
    </Popover.Trigger>
    <Popover.Portal className="palette-dash">
      <Popover.Positioner sideOffset={6} align="start" className="z-50">
        <Popover.Popup
          finalFocus={finalFocus}
          className="flex max-h-[60dvh] w-80 max-w-[calc(100vw-2rem)] flex-col gap-3 overflow-y-auto rounded-2xl bg-dash-surface p-3 shadow-lg ring-1 ring-dash-separator outline-none"
        >
          <Popover.Title className="text-dash-small font-medium">{title}</Popover.Title>
          <ul className="grid grid-cols-3 gap-2">
            {options.map(({ storageKey, label, url }) => (
              <li key={storageKey}>
                <Popover.Close
                  onClick={() => onChoose(storageKey)}
                  aria-current={storageKey === currentKey ? 'true' : undefined}
                  className={cn(
                    'block w-full overflow-hidden rounded-lg ring-offset-2 aria-[current]:ring-2 aria-[current]:ring-dash-accent',
                    FOCUS_VISIBLE,
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- オーナーにだけ返す経路 */}
                  <img
                    src={url}
                    alt={label}
                    className="aspect-square w-full bg-dash-surface-secondary object-cover"
                  />
                </Popover.Close>
              </li>
            ))}
          </ul>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
);
