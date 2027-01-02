'use client';

import '@/features/note/components/note-body.css';
import { Toggle } from '@base-ui/react/toggle';
import { ToggleGroup } from '@base-ui/react/toggle-group';
import {
  memo,
  useCallback,
  useDeferredValue,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { CodeBlock } from '@/features/note/components/code-block';
import { DRAFT_APPLIED_EVENT } from '@/features/note/components/draft-retention';
import { UrlLine } from '@/features/note/components/url-line';
import type { VisitorLinkPreview } from '@/features/note/domain/note';
import { notoSansJp } from '@/lib/fonts';
import { KEEPS_SCROLL_ATTRIBUTE } from '@/features/note/components/note-keep-position';
import { cn } from '@/lib/utils';
import { CONTROL, FOCUS_VISIBLE } from '@/shared/components/field';
import { MarkdownBody, type RenderEmbed } from '@/shared/components/markdown-body';
import { VIEW_SWITCH, viewSwitchItem } from '@/shared/components/split-view';
import { TypedTextarea } from '@/shared/components/typed-textarea';
import {
  insertParagraph,
  useMediaAttach,
  type MediaAttach,
} from '@/shared/components/use-media-attach';
import { mediaMarkOf, readMarkdown } from '@/shared/domain/markdown';
import { MEDIA_TYPES } from '@/shared/domain/media';

/**
 * note の本文の入力と、書いている途中の本文の簡易表示（#575）。
 *
 * - 簡易表示は、保存していない入力中の本文を、訪問者のページと同じ `MarkdownBody` で描く。書式と
 *   画像の位置を確かめる。背景・書体・文字の組みは訪問者のページ（src/app/notes/_note-page.tsx）に
 *   揃える。列の幅と、題・目次などの本文の外は、見た目の確認の画面が持つ。URL だけの段落は、取った
 *   ことのある参照先の情報だけを使い、取りに行かない。無ければリンクで出す（FR-028）。X の投稿は
 *   訪問者のページと同じに埋め込む
 * - 書く・並べる・表示を切り替える。欄の幅が狭ければ、書くと表示だけを切り替える。幅は画面でなく欄で決める（Sidebar を隠すと
 *   広がるため）。入力は切り替えても残し、フォームの送信に入れる
 * - 画像は、落とす・貼る・選ぶか、足した画像の一覧から選ぶと、カーソルの位置に印が入る
 */

export type NoteBodyMedia = {
  attach: MediaAttach;
  /** その note の画像の置き場のキー。足した順 */
  storageKeys: string[];
  /** 画像の `src` の前に付ける、オーナーだけが通る経路 */
  base: string;
  /** 取ったことのある参照先の情報 */
  linkPreviews: VisitorLinkPreview[];
};

export type EmbedProblemOf = (name: string, argument: string | null) => string | null;

type Props = {
  name: string;
  label: string;
  hint: string;
  /** 書き方の一覧を開くボタン。見出しの隣に置く */
  help?: ReactNode;
  defaultValue: string;
  error?: string;
  /** 編集する note の画像。まだ作っていない note は持たない */
  media?: NoteBodyMedia;
  /** 本文の `::name` の段落に差し込む部品 */
  renderEmbed?: RenderEmbed;
  /** 本文の `::name` の問題を知らせる文。簡易表示を隠していても見えるよう、欄の下に出す */
  embedProblemOf?: EmbedProblemOf;
  /** 簡易表示の地に敷く、訪問者のページと同じ紙のざらつき。app の層が渡す */
  paper?: ReactNode;
};

type View = 'write' | 'split' | 'preview';
const VIEW_LABELS: Record<View, string> = { write: '書く', split: '並べる', preview: '表示' };
const WIDE_VIEWS: View[] = ['write', 'split', 'preview'];
const NARROW_VIEWS: View[] = ['write', 'preview'];

/**
 * 選んだ見せ方。保存すると入力が置き直されるので、部品の外に持つ。簡易表示を出すかは端末にも残し、
 * 次に開いたときも同じにする。表示だけの見せ方は残さず、開いたときはいつも書けるようにする
 */
const VIEW_KEY = 'synsk:note-body-view';
let chosenView: View | null = null;
const viewListeners = new Set<() => void>();
const subscribeView = (listener: () => void) => {
  viewListeners.add(listener);
  return () => {
    viewListeners.delete(listener);
  };
};
const readView = (): View => {
  if (chosenView === null) {
    try {
      chosenView = window.localStorage.getItem(VIEW_KEY) === 'write' ? 'write' : 'split';
    } catch {
      chosenView = 'split';
    }
  }
  return chosenView;
};
const chooseView = (view: View) => {
  chosenView = view;
  if (view !== 'preview') {
    try {
      window.localStorage.setItem(VIEW_KEY, view);
    } catch {
      // 保存先が使えなければ、この画面を開いている間だけ持つ
    }
  }
  viewListeners.forEach((listener) => listener());
};

const ViewToggle = ({
  label,
  views,
  current,
  onChoose,
  className,
}: {
  label: string;
  views: View[];
  current: View;
  onChoose: (view: View) => void;
  className: string;
}) => (
  <ToggleGroup
    aria-label={`${label}の見せ方`}
    value={[current]}
    onValueChange={(values) => {
      const next = values[0] as View | undefined;
      // 選んでいる方をもう一度押しても、選んだままにする
      if (next) onChoose(next);
    }}
    className={cn(VIEW_SWITCH, className)}
  >
    {views.map((view) => (
      <Toggle key={view} value={view} className={viewSwitchItem(view === current)}>
        {VIEW_LABELS[view]}
      </Toggle>
    ))}
  </ToggleGroup>
);

const PANE_HEIGHT = 'h-[60dvh] min-h-80 @3xl:h-[72dvh]';

const renderCodeBlock = (code: ReactNode) => <CodeBlock>{code}</CodeBlock>;

const LiveBody = memo(function LiveBody({
  body,
  storageKeys,
  base,
  linkPreviews,
  renderEmbed,
}: {
  body: string;
  storageKeys: string[];
  base: string;
  linkPreviews: VisitorLinkPreview[];
  renderEmbed?: RenderEmbed;
}) {
  // 渡す関数を打つたびに作ると、本文の部品が作り直され、X の投稿を読み直す
  const mediaSrc = useCallback(
    (key: string) => (storageKeys.includes(key) ? `${base}/${key}` : null),
    [storageKeys, base],
  );
  const renderUrlLine = useCallback(
    (url: string) => (
      <UrlLine url={url} preview={linkPreviews.find((preview) => preview.url === url)} />
    ),
    [linkPreviews],
  );
  if (body.trim() === '')
    return <p className="text-text-secondary">書いた本文が、ここに表示されます</p>;
  return (
    <div className="note-body [&_figure_img]:mx-auto">
      <MarkdownBody
        body={body}
        mediaSrc={mediaSrc}
        renderCodeBlock={renderCodeBlock}
        renderUrlLine={renderUrlLine}
        renderEmbed={renderEmbed}
      />
    </div>
  );
});

const NO_KEYS: string[] = [];
const NO_LINK_PREVIEWS: VisitorLinkPreview[] = [];

export const NoteBodyField = ({
  name,
  label,
  hint,
  help,
  defaultValue,
  error,
  media,
  renderEmbed,
  embedProblemOf,
  paper,
}: Props) => {
  const id = `${useId()}-${name}`;
  const writeRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const pickerRef = useRef<HTMLInputElement>(null);
  const view = useSyncExternalStore(subscribeView, readView, () => 'split' as const);
  const [body, setBody] = useState(defaultValue);
  const shownBody = useDeferredValue(body);
  const embedProblems = useMemo(() => {
    const problems = readMarkdown(shownBody).embeds.map(({ name, argument }) =>
      embedProblemOf?.(name, argument),
    );
    return [...new Set(problems.filter((problem) => typeof problem === 'string'))];
  }, [shownBody, embedProblemOf]);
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
        <div className="flex items-center gap-3">
          <label htmlFor={id} className="text-dash-small font-medium">
            {label}
          </label>
          {help}
        </div>
        {/* 狭い欄では並べられないので、「並べる」を選んでいても入力だけを出す */}
        <ViewToggle
          label={label}
          views={NARROW_VIEWS}
          current={view === 'split' ? 'write' : view}
          onChoose={chooseView}
          className="@3xl:hidden"
        />
        <ViewToggle
          label={label}
          views={WIDE_VIEWS}
          current={view}
          onChoose={chooseView}
          className="hidden @3xl:flex"
        />
      </div>
      <p id={`${id}-hint`} className="text-sm text-dash-text-secondary">
        {hint}
      </p>
      <div className={cn('grid gap-4', view === 'split' && '@3xl:grid-cols-2')}>
        <div ref={writeRef} className={cn('min-w-0', view === 'preview' && 'hidden')}>
          <TypedTextarea
            id={id}
            name={name}
            defaultValue={defaultValue}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-hint ${id}-error` : `${id}-hint`}
            onScroll={followScroll}
            {...{ [KEEPS_SCROLL_ATTRIBUTE]: 'body' }}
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
          // 中を送れる枠なので、キーボードでも届くようにする（WCAG 2.2 SC 2.1.1）
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          {...{ [KEEPS_SCROLL_ATTRIBUTE]: 'body-preview' }}
          className={cn(
            'min-w-0 overflow-y-auto rounded-xl border border-dash-separator',
            FOCUS_VISIBLE,
            PANE_HEIGHT,
            view === 'write' && 'hidden',
            view === 'split' && 'hidden @3xl:block',
          )}
        >
          {/* ざらつきは中身の終わりまで敷くので、送る枠でなく中身の箱に置く */}
          <div
            lang="ja"
            className={`${notoSansJp.className} relative min-h-full bg-surface px-6 py-6 font-light text-text`}
          >
            {paper}
            <div className="relative">
              <LiveBody
                body={shownBody}
                storageKeys={storageKeys}
                base={media?.base ?? ''}
                linkPreviews={media?.linkPreviews ?? NO_LINK_PREVIEWS}
                renderEmbed={renderEmbed}
              />
            </div>
          </div>
        </div>
      </div>
      {error && (
        <p id={`${id}-error`} className="text-sm text-dash-danger">
          {error}
        </p>
      )}
      <div role="status" className="text-sm text-dash-danger empty:hidden">
        {embedProblems.map((problem) => (
          <p key={problem}>{problem}</p>
        ))}
      </div>

      {media ? (
        <div className={cn('flex flex-col gap-3', view === 'preview' && 'hidden')}>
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
