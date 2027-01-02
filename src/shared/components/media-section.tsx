'use client';

import { AlertDialog } from '@base-ui/react/alert-dialog';
import { Menu } from '@base-ui/react/menu';
import {
  startTransition,
  useActionState,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type DragEvent,
} from 'react';
import { cn } from '@/lib/utils';
import { FOCUS_VISIBLE } from '@/shared/components/field';
import { FormAlert } from '@/shared/components/form-alert';
import { MEDIA_BUTTON, MediaPicker, mediaLabelOf } from '@/shared/components/media-picker';
import { MEDIA_ERROR_MESSAGES } from '@/shared/components/media-upload-form';
import { mediaMarkOf } from '@/shared/domain/markdown';
import {
  MEDIA_MAX_BYTES,
  MEDIA_TYPES,
  isMediaType,
  type MediaStorageKey,
} from '@/shared/domain/media';

/**
 * 画像の区画。持ち主の画像の一覧と、画像を足すマスと、代表画像の枠を持つ。使い手は実績
 * （`ProjectMediaSection`）と note（`NoteMediaSection`）。代表画像は 1 つの枠で、空なら「設定」、
 * あれば画像と「差し替え」「削除」を出す
 * （WordPress のアイキャッチ画像の書き方、https://wordpress.org/documentation/article/page-post-settings-sidebar/ ）。
 *
 * 編集フォームの中にも置けるよう、`<form>` を持たず、ボタンから操作を呼ぶ。入力は name を持たず、
 * 編集フォームの送信に混ざらない
 */

/** 操作の結果。誤りなら出す文言、できたら null。画面を移る操作は返らない */
type Outcome = Promise<string | null>;

type Props = {
  /** 持ち主の呼び名（例: 実績） */
  ownerName: string;
  /** 区画の中の見出しの要素。画面の見出しの段に合わせる */
  heading: 'h3' | 'h5';
  /** 持ち主の画像の置き場のキー。足した順 */
  mediaStorageKeys: MediaStorageKey[];
  cardMediaKey: MediaStorageKey | null;
  /** 代表画像を選んでいないときに、枠に出す文言 */
  noCardLabel: string;
  /** 保存した本文が指す画像の置き場のキー */
  bodyMediaKeys: MediaStorageKey[];
  /** 保存した並べる画像の置き場のキー。並べる画像を持たない持ち主は渡さない */
  listedMediaKeys?: MediaStorageKey[];
  /** 画像の URL。オーナーにだけ返す経路 */
  mediaUrls: Record<string, string>;
  /** 画像を本文で使う職務経歴書の題。キーは画像の置き場のキー */
  resumesUsingMedia?: Record<string, string[]>;
  /** 代表画像を選ぶ。null なら外す */
  changeCardImage: (storageKey: MediaStorageKey | null) => Outcome;
  addMedia: (file: File, asCardImage: boolean) => Outcome;
  /** 渡さなければ「削除…」を出さない */
  deleteMedia?: (storageKey: MediaStorageKey) => Outcome;
};

const MAX_MB = MEDIA_MAX_BYTES / 1024 / 1024;

/** 送っている間に、ボタンの名前の代わりに出す文言。`SubmitButton` と同じ */
const PENDING_LABEL = '送っています…';

export const MediaSection = (props: Props) => (
  <div className="flex flex-col gap-8">
    <MediaGrid {...props} />
    {/* 代表画像が変わったら、前の誤りを残さない */}
    <CardImageSlot key={props.cardMediaKey ?? ''} {...props} />
  </div>
);

const CardImageSlot = ({
  heading: Heading,
  mediaStorageKeys,
  cardMediaKey,
  noCardLabel,
  mediaUrls,
  changeCardImage,
}: Props) => {
  const [message, dispatch, pending] = useActionState(
    (_state: string | null, storageKey: MediaStorageKey | null) => changeCardImage(storageKey),
    null,
  );
  const choose = (storageKey: MediaStorageKey | null) =>
    startTransition(() => dispatch(storageKey));

  return (
    <div className="flex flex-col gap-3">
      <Heading className="text-dash-caption font-medium text-dash-text-secondary">代表画像</Heading>
      {cardMediaKey ? (
        // eslint-disable-next-line @next/next/no-img-element -- オーナーにだけ返す経路で、最適化の経路を通さない
        <img
          src={mediaUrls[cardMediaKey]}
          alt="代表画像"
          className="aspect-video w-full max-w-sm rounded-xl bg-dash-surface-secondary object-cover"
        />
      ) : (
        <div className="flex aspect-video w-full max-w-sm items-center justify-center rounded-xl border border-dashed border-dash-separator text-dash-small text-dash-text-secondary">
          {noCardLabel}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <MediaPicker
          trigger={pending ? PENDING_LABEL : cardMediaKey ? '差し替え' : '設定'}
          title="代表画像にする画像を選ぶ"
          disabled={pending || mediaStorageKeys.length === 0}
          options={mediaStorageKeys.map((storageKey) => ({
            storageKey,
            label: mediaLabelOf(mediaStorageKeys, storageKey),
            url: mediaUrls[storageKey],
          }))}
          currentKey={cardMediaKey}
          onChoose={choose}
        />
        {cardMediaKey && (
          <button
            type="button"
            disabled={pending}
            onClick={() => choose(null)}
            className={MEDIA_BUTTON}
          >
            {pending ? PENDING_LABEL : '削除'}
          </button>
        )}
      </div>
      {mediaStorageKeys.length === 0 && (
        <p className="text-dash-caption text-dash-text-secondary">
          画像を足すと、その中から代表画像を設定できます
        </p>
      )}
      {message && <FormAlert>{message}</FormAlert>}
    </div>
  );
};

const MediaGrid = ({
  ownerName,
  heading: Heading,
  mediaStorageKeys,
  cardMediaKey,
  bodyMediaKeys,
  listedMediaKeys,
  mediaUrls,
  resumesUsingMedia,
  deleteMedia,
  addMedia,
}: Props) => (
  <div className="flex flex-col gap-3">
    <Heading className="text-dash-caption font-medium text-dash-text-secondary">
      この{ownerName}の画像
    </Heading>
    <ul className="grid grid-cols-2 gap-3 dash-sm:grid-cols-3">
      {mediaStorageKeys.map((key) => (
        <MediaItem
          key={key}
          storageKey={key}
          label={mediaLabelOf(mediaStorageKeys, key)}
          url={mediaUrls[key]}
          isCard={key === cardMediaKey}
          inBody={bodyMediaKeys.includes(key)}
          isListed={listedMediaKeys?.includes(key) ?? false}
          resumeTitles={resumesUsingMedia?.[key] ?? []}
          deleteMedia={deleteMedia}
        />
      ))}
      <AddMediaTile addMedia={addMedia} />
    </ul>
    {mediaStorageKeys.length === 0 && (
      <p className="text-dash-caption text-dash-text-secondary">
        本文の入力に画像を落とすか貼っても、ここに足されます
      </p>
    )}
  </div>
);

/** コピーしたことを出しておく長さ（ミリ秒） */
const COPIED_MS = 2000;
/** 足したことを出しておく長さ（ミリ秒）。次の操作の知らせと並べない */
const ADDED_MS = 4000;

/**
 * 一覧の画像 1 枚。画像ごとの操作は右上の「…」のメニューにまとめる（HIG の Pull-down buttons、
 * https://developer.apple.com/design/human-interface-guidelines/pull-down-buttons ）。
 * 画像は切り抜かずに収め、横長のスクリーンショットも見分けられるようにする
 */
const MediaItem = ({
  storageKey,
  label,
  url,
  isCard,
  inBody,
  isListed,
  resumeTitles,
  deleteMedia,
}: {
  storageKey: MediaStorageKey;
  label: string;
  url: string | undefined;
  isCard: boolean;
  inBody: boolean;
  isListed: boolean;
  resumeTitles: string[];
  deleteMedia: Props['deleteMedia'];
}) => {
  const [deleting, setDeleting] = useState(false);
  const [copied, setCopied] = useState<'copied' | 'failed' | null>(null);

  useEffect(() => {
    if (copied === null) return;
    const timer = setTimeout(() => setCopied(null), COPIED_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const copyMark = () => {
    navigator.clipboard.writeText(mediaMarkOf(storageKey)).then(
      () => setCopied('copied'),
      () => setCopied('failed'),
    );
  };

  return (
    <li className="flex flex-col gap-1.5">
      <div className="relative">
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className={cn('block rounded-xl', FOCUS_VISIBLE)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- オーナーにだけ返す経路 */}
          <img
            src={url}
            alt={label}
            loading="lazy"
            className="aspect-video w-full rounded-xl bg-dash-surface-secondary object-contain ring-1 ring-dash-separator"
          />
        </a>
        <Menu.Root>
          <Menu.Trigger
            aria-label={`${label}の操作`}
            className={cn(
              'glass absolute top-1.5 right-1.5 flex size-8 items-center justify-center rounded-full text-dash-small',
              FOCUS_VISIBLE,
            )}
          >
            <span aria-hidden>…</span>
          </Menu.Trigger>
          <Menu.Portal className="palette-dash">
            <Menu.Positioner sideOffset={6} align="end" className="z-50">
              <Menu.Popup className="glass min-w-44 rounded-2xl p-1.5 text-dash-small outline-none">
                <Menu.Item onClick={copyMark} className={MENU_ITEM}>
                  本文の印をコピー
                </Menu.Item>
                {deleteMedia && (
                  <Menu.Item
                    onClick={() => setDeleting(true)}
                    className={cn(MENU_ITEM, 'text-dash-danger')}
                  >
                    削除…
                  </Menu.Item>
                )}
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
        {/* 知らせは画像に重ね、下の段を押し下げない */}
        <span
          aria-live="polite"
          className={cn(
            'pointer-events-none absolute bottom-1.5 left-1.5 rounded-full text-dash-caption',
            copied && 'glass px-2.5 py-1',
          )}
        >
          {copied === 'copied' && '印をコピーしました'}
          {copied === 'failed' && 'コピーできませんでした'}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-1 text-dash-caption">
        {isCard && (
          <span className="rounded-full bg-dash-accent/12 px-2 py-0.5 font-medium text-dash-accent">
            代表画像
          </span>
        )}
        {isListed && <span className="rounded-full bg-dash-text/6 px-2 py-0.5">並べる画像</span>}
        <span
          className={cn(
            'rounded-full px-2 py-0.5',
            inBody ? 'bg-dash-text/6' : 'text-dash-text-secondary ring-1 ring-dash-separator',
          )}
        >
          {inBody ? '本文で使用中' : '本文で未使用'}
        </span>
      </div>
      {deleteMedia && (
        <DeleteMediaDialog
          open={deleting}
          onOpenChange={setDeleting}
          storageKey={storageKey}
          label={label}
          isListed={isListed}
          resumeTitles={resumeTitles}
          deleteMedia={deleteMedia}
        />
      )}
    </li>
  );
};

const MENU_ITEM =
  'flex cursor-default items-center rounded-xl px-3 py-1.5 outline-none select-none data-[highlighted]:bg-dash-accent data-[highlighted]:text-dash-on-accent';

/**
 * 画像を 1 枚消す確認。画像のメニューの「削除…」で開く。確認は AlertDialog で出し、初めのフォーカスは
 * 「やめる」に置く（HIG の Alerts、https://developer.apple.com/design/human-interface-guidelines/alerts ）。
 * 並べる画像ならそこからも外れることを、職務経歴書の本文で使う画像ならその題を、確認に出す。本文と職務経歴書に残った印は書き換えない
 */
const DeleteMediaDialog = ({
  open,
  onOpenChange,
  storageKey,
  label,
  isListed,
  resumeTitles,
  deleteMedia,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storageKey: MediaStorageKey;
  label: string;
  isListed: boolean;
  resumeTitles: string[];
  deleteMedia: NonNullable<Props['deleteMedia']>;
}) => {
  const [message, dispatch, pending] = useActionState(() => deleteMedia(storageKey), null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  return (
    <>
      <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
        <AlertDialog.Portal className="palette-dash">
          <AlertDialog.Backdrop className="fixed inset-0 z-50 bg-dash-text/20" />
          <AlertDialog.Popup
            initialFocus={cancelRef}
            className="fixed top-1/2 left-1/2 z-50 flex w-80 max-w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col gap-3 rounded-2xl bg-dash-surface p-4 shadow-lg ring-1 ring-dash-separator outline-none"
          >
            <AlertDialog.Title className="text-dash-small font-medium">
              {label}を削除しますか
            </AlertDialog.Title>
            <AlertDialog.Description className="text-dash-small text-dash-text-secondary">
              削除すると戻せません。
              {isListed && '並べる画像からも外れます。'}
              {resumeTitles.length > 0 &&
                `次の職務経歴書の本文で使っています: ${resumeTitles.join('、')}`}
            </AlertDialog.Description>
            <div className="flex justify-end gap-2">
              <AlertDialog.Close ref={cancelRef} className={MEDIA_BUTTON}>
                やめる
              </AlertDialog.Close>
              <button
                type="button"
                disabled={pending}
                onClick={() => startTransition(() => dispatch())}
                className={cn(MEDIA_BUTTON, 'text-dash-danger')}
              >
                {pending ? PENDING_LABEL : '削除する'}
              </button>
            </div>
          </AlertDialog.Popup>
        </AlertDialog.Portal>
      </AlertDialog.Root>
      {message && <FormAlert>{message}</FormAlert>}
    </>
  );
};

/**
 * 一覧の最後のマスで、本文に入れずに画像を 1 枚足す（FR-028 の「本文とは別に登録」）。押すか画像を
 * 落とすと選べ、選んだ画像は一覧と同じ横長でマスの中に出す。足した後の並びを、足す前に見られる。
 * 形式と大きさは選んだ時点でも確かめる。送った後の検査はサーバーが持つ
 */
const AddMediaTile = ({ addMedia }: { addMedia: Props['addMedia'] }) => {
  const [asCard, setAsCard] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  /** 画面を移らずに足せたか。少しの間だけ知らせを出す */
  const [added, setAdded] = useState(false);
  const hintId = useId();

  // 選んだファイルのプレビューの URL。選び直すか、マスが消えたら手放す
  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );

  const clear = () => {
    if (inputRef.current) inputRef.current.value = '';
    setFile(null);
    setAsCard(false);
  };

  useEffect(() => {
    if (!added) return;
    const timer = setTimeout(() => setAdded(false), ADDED_MS);
    return () => clearTimeout(timer);
  }, [added]);

  const [serverError, dispatch, pending] = useActionState(
    async (_state: string | null, picked: File) => {
      const error = await addMedia(picked, asCard);
      if (error === null) {
        clear();
        setAdded(true);
      }
      return error;
    },
    null,
  );

  const choose = (picked: File | undefined) => {
    setLocalError(null);
    setAdded(false);
    if (!picked) return clear();
    if (!isMediaType(picked.type)) {
      clear();
      return setLocalError(MEDIA_ERROR_MESSAGES['unsupported-type']);
    }
    if (picked.size > MEDIA_MAX_BYTES) {
      clear();
      return setLocalError(MEDIA_ERROR_MESSAGES['too-large']);
    }
    setFile(picked);
  };

  const drop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    setDragging(false);
    const files = event.dataTransfer.files;
    choose(files[0]);
  };

  const message = localError ?? serverError;

  return (
    <li className="flex flex-col gap-1.5">
      <div className="flex flex-col gap-1.5">
        {/* ファイルの入力は選ぶためだけに隠して置く。送るのは選んだファイル */}
        <input
          ref={inputRef}
          type="file"
          accept={MEDIA_TYPES.join(',')}
          aria-describedby={hintId}
          onChange={(event) => choose(event.currentTarget.files?.[0])}
          className="peer sr-only"
          id={`${hintId}-input`}
        />
        {file && previewUrl ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- 手元のファイルのプレビュー */}
            <img
              src={previewUrl}
              alt={`足す画像: ${file.name}`}
              className="aspect-video w-full rounded-xl bg-dash-surface-secondary object-contain ring-2 ring-dash-accent"
            />
            <p className="truncate text-dash-caption text-dash-text-secondary" title={file.name}>
              {file.name}
            </p>
            <label className="flex items-center gap-2 text-dash-small">
              <input
                type="checkbox"
                checked={asCard}
                onChange={(event) => setAsCard(event.currentTarget.checked)}
                // 区画は編集フォームの中にある。チェックボックスの Enter は、ブラウザがフォームの送信に
                // 当てる（implicit submission）ため止め、編集の保存に送らない
                onKeyDown={(event) => {
                  if (event.key === 'Enter') event.preventDefault();
                }}
                className={cn('size-4 accent-dash-accent', FOCUS_VISIBLE)}
              />
              代表画像にする
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={pending}
                onClick={() => startTransition(() => dispatch(file))}
                className={cn(
                  MEDIA_BUTTON,
                  'bg-dash-accent text-dash-on-accent ring-0 hover:bg-dash-accent/90',
                )}
              >
                {pending ? PENDING_LABEL : '足す'}
              </button>
              <button type="button" disabled={pending} onClick={clear} className={MEDIA_BUTTON}>
                やめる
              </button>
            </div>
          </>
        ) : (
          <label
            htmlFor={`${hintId}-input`}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={drop}
            className={cn(
              'flex aspect-video w-full cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl border border-dashed border-dash-separator px-2 text-center text-dash-text-secondary hover:bg-dash-text/5',
              'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-dash-focus',
              dragging && 'border-dash-accent bg-dash-accent/8 text-dash-accent',
            )}
          >
            <span aria-hidden className="text-dash-heading-2 leading-none">
              ＋
            </span>
            <span className="text-dash-small font-medium">画像を足す</span>
            <span id={hintId} className="flex flex-col text-dash-caption">
              <span>落とすか押して選ぶ</span>
              <span>{MAX_MB} MB まで</span>
            </span>
          </label>
        )}
        {message && <FormAlert>{message}</FormAlert>}
        <p role="status" className="text-dash-caption empty:hidden">
          {added ? '画像を足しました' : ''}
        </p>
      </div>
    </li>
  );
};
