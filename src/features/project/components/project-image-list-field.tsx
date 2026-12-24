'use client';

import { useEffect, useId, useRef, useState } from 'react';
import {
  readProjectImages,
  serializeProjectImages,
  type ProjectImage,
} from '@/features/project/domain/project';
import {
  MEDIA_BUTTON,
  MediaPicker,
  mediaLabelOf,
} from '@/features/project/components/media-picker';
import { cn } from '@/lib/utils';
import { CONTROL, FOCUS_VISIBLE } from '@/shared/components/field';
import type { MediaStorageKey } from '@/shared/domain/media';

/**
 * 本文の傍らに並べる画像の欄（issue #519）。その実績の画像から選び、外し、順を変え、代替テキストと
 * キャプションを入れる。順はボタンで変え、キーボードでも同じ操作で変えられる。
 *
 * 値は隠れた入力 1 つに JSON で持ち、実績の編集フォームの「保存する」で、ほかの項目と一緒に送る。
 * 画像ごとの入力は name を持たない。隠れた入力の値を書き換えても input のイベントは出ないので、
 * 変わったら出し、フォームの直しかけの読み取りに知らせる（src/shared/components/token-field.tsx と同じ）
 */

type Item = { storageKey: MediaStorageKey; alt: string; caption: string };

const toItems = (value: string): Item[] =>
  (readProjectImages(value) ?? []).map((image) => ({ ...image, caption: image.caption ?? '' }));

const toValue = (items: Item[]) => serializeProjectImages(items satisfies ProjectImage[]);

export const ProjectImageListField = ({
  name,
  defaultValue,
  mediaStorageKeys,
  mediaSrc,
  error,
  showMissingAlt,
}: {
  name: string;
  /** 並べる画像の JSON（`serializeProjectImages`） */
  defaultValue: string;
  /** この実績の画像の置き場のキー。足した順 */
  mediaStorageKeys: MediaStorageKey[];
  mediaSrc: (storageKey: MediaStorageKey) => string | null;
  error?: string;
  /** 代替テキストの無い画像の入力を、誤りとして示すか */
  showMissingAlt: boolean;
}) => {
  const id = useId();
  const [stored, setStored] = useState(() => toItems(defaultValue));
  const [announcement, setAnnouncement] = useState('');
  const hiddenRef = useRef<HTMLInputElement>(null);
  const addRef = useRef<HTMLDivElement>(null);
  const changed = useRef(false);
  const focusAdd = useRef(false);
  const added = useRef<MediaStorageKey | null>(null);

  // 並べた後に消した画像は、並びからも外す
  const items = stored.filter((item) => mediaStorageKeys.includes(item.storageKey));

  useEffect(() => {
    if (!changed.current) return;
    changed.current = false;
    hiddenRef.current?.dispatchEvent(new Event('input', { bubbles: true }));
    if (!focusAdd.current) return;
    // 外した画像のボタンは消えるので、フォーカスを「画像を選ぶ」へ移す
    focusAdd.current = false;
    addRef.current?.querySelector('button')?.focus();
  }, [stored]);

  const change = (next: Item[], message = '') => {
    changed.current = true;
    setStored(next);
    setAnnouncement(message);
  };
  const altIdOf = (storageKey: MediaStorageKey) => `${id}-${storageKey}-alt`;
  const labelOf = (storageKey: MediaStorageKey) => mediaLabelOf(mediaStorageKeys, storageKey);

  const edit = (index: number, values: Partial<Item>) =>
    change(items.map((item, i) => (i === index ? { ...item, ...values } : item)));

  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return;
    const next = [...items];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    change(next, `${labelOf(item.storageKey)}を ${to + 1} 番目に移しました`);
  };

  const remove = (index: number) => {
    focusAdd.current = true;
    change(
      items.filter((_, i) => i !== index),
      `${labelOf(items[index].storageKey)}を外しました`,
    );
  };

  const candidates = mediaStorageKeys.filter(
    (key) => !items.some((item) => item.storageKey === key),
  );

  return (
    <div
      role="group"
      aria-labelledby={`${id}-label`}
      aria-describedby={`${id}-hint`}
      className="flex flex-col gap-3"
    >
      <div className="flex flex-col gap-1">
        <h5 id={`${id}-label`} className="text-dash-caption font-medium text-dash-text-secondary">
          並べる画像
        </h5>
        <p id={`${id}-hint`} className="text-dash-caption text-dash-text-secondary">
          実績のページで、本文の傍らにこの順で出します。代表画像は、ここに入れなくても出ます。「保存する」を押すと反映します
        </p>
      </div>
      <input ref={hiddenRef} type="hidden" name={name} value={toValue(items)} />
      {items.length > 0 && (
        <ol className="flex flex-col gap-4">
          {items.map((item, index) => {
            const label = labelOf(item.storageKey);
            const missing = showMissingAlt && item.alt.trim() === '';
            const altId = altIdOf(item.storageKey);
            const captionId = `${id}-${item.storageKey}-caption`;
            const first = index === 0;
            const last = index === items.length - 1;
            return (
              <li
                key={item.storageKey}
                aria-label={label}
                className="flex flex-col gap-3 dash-sm:flex-row"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- オーナーにだけ返す経路 */}
                <img
                  src={mediaSrc(item.storageKey) ?? undefined}
                  alt={label}
                  loading="lazy"
                  className="aspect-video w-full shrink-0 self-start rounded-xl bg-dash-surface-secondary object-contain ring-1 ring-dash-separator dash-sm:w-40"
                />
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="flex flex-col gap-1">
                    <label htmlFor={altId} className="text-dash-small font-medium">
                      <span className="sr-only">{label}の</span>代替テキスト
                    </label>
                    <input
                      id={altId}
                      type="text"
                      value={item.alt}
                      autoComplete="off"
                      onChange={(event) => edit(index, { alt: event.currentTarget.value })}
                      aria-invalid={missing ? true : undefined}
                      aria-describedby={missing ? `${id}-error` : undefined}
                      className={cn(CONTROL, FOCUS_VISIBLE)}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor={captionId} className="text-dash-small font-medium">
                      <span className="sr-only">{label}の</span>キャプション（無くてもよい）
                    </label>
                    <input
                      id={captionId}
                      type="text"
                      value={item.caption}
                      autoComplete="off"
                      onChange={(event) => edit(index, { caption: event.currentTarget.value })}
                      className={cn(CONTROL, FOCUS_VISIBLE)}
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {/* 端では disabled にしない。押し続けて端に着いたときに、フォーカスを失わないため */}
                    <button
                      type="button"
                      aria-label={`${label}を上へ`}
                      aria-disabled={first}
                      onClick={() => move(index, index - 1)}
                      className={cn(MEDIA_BUTTON, 'aria-disabled:opacity-50')}
                    >
                      上へ
                    </button>
                    <button
                      type="button"
                      aria-label={`${label}を下へ`}
                      aria-disabled={last}
                      onClick={() => move(index, index + 1)}
                      className={cn(MEDIA_BUTTON, 'aria-disabled:opacity-50')}
                    >
                      下へ
                    </button>
                    <button
                      type="button"
                      aria-label={`${label}を並びから外す`}
                      onClick={() => remove(index)}
                      className={MEDIA_BUTTON}
                    >
                      外す
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
      <div ref={addRef}>
        <MediaPicker
          trigger="画像を選ぶ"
          title="並べる画像を選ぶ"
          disabled={candidates.length === 0}
          options={candidates.map((storageKey) => ({
            storageKey,
            label: labelOf(storageKey),
            url: mediaSrc(storageKey) ?? undefined,
          }))}
          onChoose={(storageKey) => {
            added.current = storageKey;
            change(
              [...items, { storageKey, alt: '', caption: '' }],
              `${labelOf(storageKey)}を ${items.length + 1} 番目に足しました`,
            );
          }}
          // 選んだら、次に入れる代替テキストへ移す。選ばずに閉じたら、開いたボタンへ戻す
          finalFocus={() => {
            const storageKey = added.current;
            added.current = null;
            return storageKey === null ? true : document.getElementById(altIdOf(storageKey));
          }}
        />
      </div>
      {mediaStorageKeys.length === 0 && (
        <p className="text-dash-caption text-dash-text-secondary">
          画像を足すと、その中から選べます
        </p>
      )}
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
      {error && (
        <p id={`${id}-error`} className="text-sm text-dash-danger">
          {error}
        </p>
      )}
    </div>
  );
};
