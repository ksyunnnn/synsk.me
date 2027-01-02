'use client';

import '@/features/note/components/note-body.css';
import { Toggle } from '@base-ui/react/toggle';
import { ToggleGroup } from '@base-ui/react/toggle-group';
import { memo, useDeferredValue, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { CodeBlock } from '@/features/note/components/code-block';
import { DRAFT_APPLIED_EVENT } from '@/features/note/components/draft-retention';
import { LinkCard } from '@/features/note/components/link-card';
import { cn } from '@/lib/utils';
import { CONTROL, FOCUS_VISIBLE } from '@/shared/components/field';
import { MarkdownBody } from '@/shared/components/markdown-body';
import { VIEW_SWITCH, viewSwitchItem } from '@/shared/components/split-view';
import { TypedTextarea } from '@/shared/components/typed-textarea';
import {
  insertParagraph,
  useMediaAttach,
  type MediaAttach,
} from '@/shared/components/use-media-attach';
import { mediaMarkOf } from '@/shared/domain/markdown';
import { MEDIA_TYPES } from '@/shared/domain/media';

/**
 * note の本文の入力と、書いている途中の本文の簡易表示（#575）。
 *
 * - 簡易表示は、保存していない入力中の本文を、訪問者のページと同じ `MarkdownBody` で描く。書式と
 *   画像の位置を確かめるためのもので、背景や書体は揃えない。本番と同じ姿は見た目の確認の画面が持つ。
 *   URL だけの段落は、参照先の情報を取りに行かず、リンクで出す（FR-028）
 * - 欄の幅が広ければ入力の横に並べ、狭ければ切り替える。幅は画面でなく欄で決める（Sidebar を隠すと
 *   広がるため）。入力は切り替えても残し、フォームの送信に入れる
 * - 画像は、落とす・貼る・選ぶか、足した画像の一覧から選ぶと、カーソルの位置に印が入る
 */

export type NoteBodyMedia = {
  attach: MediaAttach;
  /** その note の画像の置き場のキー。足した順 */
  storageKeys: string[];
  /** 画像の `src` の前に付ける、オーナーだけが通る経路 */
  base: string;
};

type Props = {
  name: string;
  label: string;
  hint: ReactNode;
  defaultValue: string;
  error?: string;
  /** 編集する note の画像。まだ作っていない note は持たない */
  media?: NoteBodyMedia;
  /** 本文の `::name` の段落に差し込む部品 */
  renderEmbed?: (name: string) => ReactNode;
};

type View = 'write' | 'preview';
const VIEWS: { value: View; label: string }[] = [
  { value: 'write', label: '書く' },
  { value: 'preview', label: '表示' },
];

const PANE_HEIGHT = 'h-[60dvh] min-h-80 @3xl:h-[72dvh]';

const LiveBody = memo(function LiveBody({
  body,
  storageKeys,
  base,
  renderEmbed,
}: {
  body: string;
  storageKeys: string[];
  base: string;
  renderEmbed?: (name: string) => ReactNode;
}) {
  if (body.trim() === '')
    return <p className="text-dash-text-secondary">書いた本文が、ここに表示されます</p>;
  return (
    <div className="note-body [&_figure_img]:mx-auto">
      <MarkdownBody
        body={body}
        mediaSrc={(key) => (storageKeys.includes(key) ? `${base}/${key}` : null)}
        renderCodeBlock={(code) => <CodeBlock>{code}</CodeBlock>}
        renderUrlLine={(url) => <LinkCard url={url} />}
        renderEmbed={renderEmbed}
      />
    </div>
  );
});

const NO_KEYS: string[] = [];

export const NoteBodyField = ({
  name,
  label,
  hint,
  defaultValue,
  error,
  media,
  renderEmbed,
}: Props) => {
  const id = `${useId()}-${name}`;
  const writeRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const pickerRef = useRef<HTMLInputElement>(null);
  const [view, setView] = useState<View>('write');
  const [body, setBody] = useState(defaultValue);
  const shownBody = useDeferredValue(body);
  const textarea = () => writeRef.current?.querySelector('textarea') ?? null;
  const { upload, dragging, uploading, uploadError, handlers } = useMediaAttach(
    media?.attach,
    textarea,
  );
  const storageKeys = media?.storageKeys ?? NO_KEYS;

  // 入力はブラウザが値を持つ。打つ・印を入れるは input、書きかけを戻すのは専用のイベントで知る
  useEffect(() => {
    const element = textarea();
    const form = element?.form;
    if (!element || !form) return;
    const read = () => setBody(element.value);
    // 送信の後の reset は、値が戻る前に起きる
    const readLater = () => setTimeout(read);
    read();
    element.addEventListener('input', read);
    form.addEventListener(DRAFT_APPLIED_EVENT, read);
    form.addEventListener('reset', readLater);
    return () => {
      element.removeEventListener('input', read);
      form.removeEventListener(DRAFT_APPLIED_EVENT, read);
      form.removeEventListener('reset', readLater);
    };
  }, [defaultValue]);

  /** 入力を送った割合だけ、横の表示も送る */
  const followScroll = () => {
    const from = textarea();
    const to = previewRef.current;
    if (!from || !to) return;
    const room = from.scrollHeight - from.clientHeight;
    if (room > 0) to.scrollTop = (from.scrollTop / room) * (to.scrollHeight - to.clientHeight);
  };

  const insert = (storageKey: string) => {
    const element = textarea();
    if (!element) return;
    insertParagraph(element, mediaMarkOf(storageKey));
    element.focus();
  };

  return (
    <div className="@container flex flex-col gap-2">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <label htmlFor={id} className="text-dash-small font-medium">
          {label}
        </label>
        <ToggleGroup
          aria-label={`${label}の見せ方`}
          value={[view]}
          onValueChange={(values) => {
            const next = values[0] as View | undefined;
            // 選んでいる方をもう一度押しても、選んだままにする
            if (next) setView(next);
          }}
          className={cn(VIEW_SWITCH, '@3xl:hidden')}
        >
          {VIEWS.map((option) => (
            <Toggle
              key={option.value}
              value={option.value}
              className={viewSwitchItem(view === option.value)}
            >
              {option.label}
            </Toggle>
          ))}
        </ToggleGroup>
      </div>
      <p id={`${id}-hint`} className="text-sm text-dash-text-secondary">
        {hint}
      </p>
      <div className="grid gap-4 @3xl:grid-cols-2">
        <div ref={writeRef} className={cn('min-w-0', view === 'preview' && 'hidden @3xl:block')}>
          <TypedTextarea
            id={id}
            name={name}
            defaultValue={defaultValue}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-hint ${id}-error` : `${id}-hint`}
            onScroll={followScroll}
            className={cn(
              CONTROL,
              FOCUS_VISIBLE,
              PANE_HEIGHT,
              'block resize-y',
              dragging && 'border-dash-accent bg-dash-accent/5',
            )}
            {...handlers}
          />
        </div>
        <div
          ref={previewRef}
          role="region"
          aria-label={`${label}の表示`}
          tabIndex={0}
          className={cn(
            'min-w-0 overflow-y-auto rounded-xl border border-dash-separator px-4 py-3',
            FOCUS_VISIBLE,
            PANE_HEIGHT,
            view === 'write' && 'hidden @3xl:block',
          )}
        >
          <LiveBody
            body={shownBody}
            storageKeys={storageKeys}
            base={media?.base ?? ''}
            renderEmbed={renderEmbed}
          />
        </div>
      </div>
      {error && (
        <p id={`${id}-error`} className="text-sm text-dash-danger">
          {error}
        </p>
      )}

      {media ? (
        <div className={cn('flex flex-col gap-3', view === 'preview' && 'hidden @3xl:flex')}>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-dash-caption text-dash-text-secondary">
            <button
              type="button"
              onClick={() => pickerRef.current?.click()}
              className={cn(
                'rounded-full px-3 py-1.5 text-dash-small font-medium text-dash-text ring-1 ring-dash-separator hover:bg-dash-text/5',
                FOCUS_VISIBLE,
              )}
            >
              画像を入れる
            </button>
            <span>貼り付けかドラッグ＆ドロップでも、カーソルの位置に入ります</span>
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
          <p aria-live="polite" className="text-dash-caption text-dash-text-secondary empty:hidden">
            {uploading > 0 ? `画像を置いています（${uploading} 枚）` : ''}
          </p>
          {uploadError && (
            <p role="alert" className="text-sm text-dash-danger">
              {uploadError}
            </p>
          )}
          {storageKeys.length > 0 && (
            <div className="flex flex-col gap-1">
              <p className="text-dash-caption text-dash-text-secondary">
                足した画像。押すと、カーソルの位置に入ります
              </p>
              <ul className="flex flex-wrap gap-3">
                {storageKeys.map((key, index) => (
                  <li key={key}>
                    <button
                      type="button"
                      onClick={() => insert(key)}
                      aria-label={`画像 ${index + 1} を本文に入れる`}
                      className={cn(
                        'flex flex-col gap-1 rounded-lg text-left text-dash-caption',
                        FOCUS_VISIBLE,
                      )}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- オーナーにだけ返す経路 */}
                      <img
                        src={`${media.base}/${key}`}
                        alt=""
                        className="size-24 rounded-lg bg-dash-surface-secondary object-cover"
                      />
                      <span>画像 {index + 1}</span>
                      <span className="text-dash-text-secondary">
                        {shownBody.includes(key) ? '本文にあり' : '本文になし'}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <p className="text-dash-caption text-dash-text-secondary">
          画像は、note を作った後の画面で入れられます
        </p>
      )}
    </div>
  );
};
