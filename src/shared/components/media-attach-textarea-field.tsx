'use client';

import { Tabs } from '@base-ui/react/tabs';
import { useId, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { CONTROL, FOCUS_VISIBLE } from '@/shared/components/field';
import { MarkdownBody } from '@/shared/components/markdown-body';
import { useMediaAttach, type MediaAttach } from '@/shared/components/use-media-attach';
import { TypedTextarea } from '@/shared/components/typed-textarea';
import { MEDIA_TYPES, type MediaStorageKey } from '@/shared/domain/media';

/**
 * 本文の入力。「書く」と「プレビュー」のタブを持つ（GitHub のコメントの入力の書き方、
 * https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/about-writing-and-formatting-on-github ）。
 *
 * 画像を落とす・貼る・選ぶと、すぐ置き場に置き、カーソルの位置に画像の印を入れる
 * （https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/attaching-files ）。
 * 置いている間は、置く画像の名前を持つ仮の印を入れる（HIG Drag and drop の「show a placeholder」）。
 * 入れた印は入力の値で、保存するまで本文に書かない。値を書き換えた後に input のイベントを出し、
 * フォームの直しかけの読み取り（`useDraft` の `bind`）に知らせる。1 回の送信で 1 枚
 * （specs/003-note/research.md の R12）。
 *
 * プレビューは、保存していない入力中の本文を、訪問者のページと同じ `MarkdownBody` で描く。
 * 「書く」の入力はプレビューの間も残し、フォームの送信に入れる。使い手は実績の本文
 */

type Props = {
  name: string;
  label: string;
  rows?: number;
  defaultValue: string;
  error?: string;
  attach: MediaAttach;
  /** プレビューの画像の `src`。出さない画像は null */
  mediaSrc: (storageKey: MediaStorageKey) => string | null;
  /** プレビューの中身を描く。渡さなければ `MarkdownBody` だけで描く */
  renderPreview?: (body: string) => ReactNode;
};

const TAB = cn(
  'rounded-full px-3 py-1 font-medium text-dash-text-secondary data-[active]:bg-dash-text/6 data-[active]:text-dash-text',
  FOCUS_VISIBLE,
);

export const MediaAttachTextareaField = ({
  name,
  label,
  rows,
  defaultValue,
  error,
  attach,
  mediaSrc,
  renderPreview,
}: Props) => {
  const id = `${useId()}-${name}`;
  const textareaRef = useRef<HTMLDivElement>(null);
  const pickerRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<'write' | 'preview'>('write');
  const [previewBody, setPreviewBody] = useState('');

  const textarea = () => textareaRef.current?.querySelector('textarea') ?? null;
  const { upload, dragging, uploading, uploadError, handlers } = useMediaAttach(attach, textarea);

  const errorId = `${id}-error`;

  return (
    <Tabs.Root
      value={tab}
      onValueChange={(value) => {
        if (value === 'preview') setPreviewBody(textarea()?.value ?? '');
        setTab(value === 'preview' ? 'preview' : 'write');
      }}
      className="flex flex-col gap-1"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className="text-dash-small font-medium">
          {label}
        </label>
        <Tabs.List aria-label={`${label}の表示`} className="flex gap-1 text-dash-small">
          <Tabs.Tab value="write" className={TAB}>
            書く
          </Tabs.Tab>
          <Tabs.Tab value="preview" className={TAB}>
            プレビュー
          </Tabs.Tab>
        </Tabs.List>
      </div>
      <Tabs.Panel value="write" keepMounted className="flex flex-col gap-2">
        <div ref={textareaRef}>
          <TypedTextarea
            id={id}
            name={name}
            rows={rows}
            defaultValue={defaultValue}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            className={cn(
              CONTROL,
              FOCUS_VISIBLE,
              dragging && 'border-dash-accent bg-dash-accent/5',
            )}
            {...handlers}
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-dash-caption text-dash-text-secondary">
          <button
            type="button"
            onClick={() => pickerRef.current?.click()}
            className={cn(
              'rounded-full px-3 py-1 font-medium text-dash-text ring-1 ring-dash-separator hover:bg-dash-text/5',
              FOCUS_VISIBLE,
            )}
          >
            画像を選ぶ
          </button>
          <span>ドラッグ＆ドロップか貼り付けでも、カーソルの位置に画像を入れられます</span>
          <input
            ref={pickerRef}
            type="file"
            accept={MEDIA_TYPES.join(',')}
            multiple
            hidden
            onChange={(event) => {
              const files = Array.from(event.currentTarget.files ?? []);
              event.currentTarget.value = '';
              void upload(files);
            }}
          />
        </div>
      </Tabs.Panel>
      <Tabs.Panel
        value="preview"
        className={
          renderPreview
            ? 'flex flex-col gap-3'
            : 'flex min-h-40 flex-col gap-2 rounded-xl border border-dash-separator px-3 py-2'
        }
      >
        {previewBody.trim() === '' ? (
          <p className="text-dash-text-secondary">本文はありません</p>
        ) : renderPreview ? (
          renderPreview(previewBody)
        ) : (
          <MarkdownBody body={previewBody} mediaSrc={mediaSrc} />
        )}
      </Tabs.Panel>
      <p aria-live="polite" className="text-dash-caption text-dash-text-secondary empty:hidden">
        {uploading > 0 ? `画像を置いています（${uploading} 枚）` : ''}
      </p>
      {uploadError && (
        <p role="alert" className="text-sm text-dash-danger">
          {uploadError}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-sm text-dash-danger">
          {error}
        </p>
      )}
    </Tabs.Root>
  );
};
