'use client';

import { AlertDialog } from '@base-ui/react/alert-dialog';
import { Menu } from '@base-ui/react/menu';
import { Popover } from '@base-ui/react/popover';
import { useActionState, useEffect, useId, useMemo, useRef, useState, type DragEvent } from 'react';
import {
  AS_CARD_IMAGE_FIELD,
  CARD_IMAGE_FIELD,
  DELETE_MEDIA_FIELD,
  NO_CARD_IMAGE,
  PROJECT_UID_FIELD,
  type CardImageFormResult,
  type DeleteMediaFormResult,
} from '@/features/project/domain/project';
import { cn } from '@/lib/utils';
import { FORBIDDEN_MESSAGE, FormAlert } from '@/shared/components/form-alert';
import { MEDIA_ERROR_MESSAGES } from '@/shared/components/media-upload-form';
import { SubmitButton } from '@/shared/components/submit-button';
import { mediaMarkOf } from '@/shared/domain/markdown';
import {
  MEDIA_FILE_FIELD,
  MEDIA_MAX_BYTES,
  MEDIA_TYPES,
  isMediaType,
  type MediaFormResult,
  type MediaStorageKey,
} from '@/shared/domain/media';

/**
 * 実績の画像の区画。代表画像の枠と、その実績の画像の一覧と、画像を足すフォームを持つ
 * （FR-027・FR-028）。代表画像は 1 つの枠で、空なら「設定」、あれば画像と「差し替え」「削除」を出す
 * （WordPress のアイキャッチ画像の書き方、https://wordpress.org/documentation/article/page-post-settings-sidebar/ ）。
 * 本文に画像を入れるのは本文の入力（`MediaAttachTextareaField`）で、この区画は印を出さない。
 * Server Action は props で受け取る（ADR-0026 の依存の向き 3）
 */

type Props = {
  projectUid: string;
  /** この実績の画像の置き場のキー。足した順 */
  mediaStorageKeys: string[];
  cardMediaKey: string | null;
  /** 保存した本文が指す画像の置き場のキー */
  bodyMediaKeys: string[];
  /** 画像の URL。オーナーにだけ返す経路 */
  mediaUrls: Record<string, string>;
  /** 画像を本文で使う職務経歴書の題。キーは画像の置き場のキー */
  resumesUsingMedia: Record<string, string[]>;
  changeCardImage: (
    state: CardImageFormResult | null,
    formData: FormData,
  ) => Promise<CardImageFormResult>;
  addMedia: (state: MediaFormResult | null, formData: FormData) => Promise<MediaFormResult>;
  deleteMedia: (
    state: DeleteMediaFormResult | null,
    formData: FormData,
  ) => Promise<DeleteMediaFormResult>;
};

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
const BUTTON = cn(
  'rounded-full px-4 py-1.5 text-small font-medium ring-1 ring-border hover:bg-foreground/5 disabled:opacity-50',
  FOCUS,
);
const MAX_MB = MEDIA_MAX_BYTES / 1024 / 1024;

export const ProjectMediaSection = (props: Props) => (
  <div className="flex flex-col gap-8">
    <CardImageSlot {...props} />
    <MediaGrid {...props} />
  </div>
);

const CardImageSlot = ({
  projectUid,
  mediaStorageKeys,
  cardMediaKey,
  mediaUrls,
  changeCardImage,
}: Props) => {
  const [result, formAction] = useActionState(changeCardImage, null);
  const formId = useId();
  const message =
    result?.status === 'forbidden'
      ? FORBIDDEN_MESSAGE
      : result?.status === 'invalid'
        ? result.errors[CARD_IMAGE_FIELD] === 'media-not-owned'
          ? 'この実績の画像だけを代表画像に選べます'
          : '代表画像を選び直してください'
        : null;

  return (
    <form id={formId} action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name={PROJECT_UID_FIELD} value={projectUid} />
      <h4 className="text-small font-medium">代表画像</h4>
      {cardMediaKey ? (
        // eslint-disable-next-line @next/next/no-img-element -- オーナーにだけ返す経路で、最適化の経路を通さない
        <img
          src={mediaUrls[cardMediaKey]}
          alt="代表画像"
          className="aspect-video w-full max-w-sm rounded-xl bg-muted object-cover"
        />
      ) : (
        <div className="flex aspect-video w-full max-w-sm items-center justify-center rounded-xl border border-dashed border-border text-small text-muted-foreground">
          代表画像はありません
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <CardImagePicker
          formId={formId}
          label={cardMediaKey ? '差し替え' : '設定'}
          mediaStorageKeys={mediaStorageKeys}
          cardMediaKey={cardMediaKey}
          mediaUrls={mediaUrls}
        />
        {cardMediaKey && (
          <SubmitButton name={CARD_IMAGE_FIELD} value={NO_CARD_IMAGE} className={BUTTON}>
            削除
          </SubmitButton>
        )}
      </div>
      {mediaStorageKeys.length === 0 && (
        <p className="text-caption text-muted-foreground">
          画像を足すと、その中から代表画像を設定できます
        </p>
      )}
      {message && <FormAlert>{message}</FormAlert>}
    </form>
  );
};

/** この実績の画像から代表画像を選ぶ Popover。選ぶと送る。中の画像は枠のフォームの送信のボタン */
const CardImagePicker = ({
  formId,
  label,
  mediaStorageKeys,
  cardMediaKey,
  mediaUrls,
}: {
  formId: string;
  label: string;
  mediaStorageKeys: string[];
  cardMediaKey: string | null;
  mediaUrls: Record<string, string>;
}) => (
  <Popover.Root>
    <Popover.Trigger className={BUTTON} disabled={mediaStorageKeys.length === 0}>
      {label}
    </Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner sideOffset={6} align="start" className="z-50">
        <Popover.Popup className="flex max-h-[60dvh] w-80 max-w-[calc(100vw-2rem)] flex-col gap-3 overflow-y-auto rounded-2xl bg-background p-3 shadow-lg ring-1 ring-border outline-none">
          <Popover.Title className="text-small font-medium">代表画像にする画像を選ぶ</Popover.Title>
          <ul className="grid grid-cols-3 gap-2">
            {mediaStorageKeys.map((key, index) => (
              <li key={key}>
                <button
                  type="submit"
                  form={formId}
                  name={CARD_IMAGE_FIELD}
                  value={key}
                  aria-current={key === cardMediaKey ? 'true' : undefined}
                  className={cn(
                    'block w-full overflow-hidden rounded-lg ring-offset-2 aria-[current]:ring-2 aria-[current]:ring-tint',
                    FOCUS,
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- オーナーにだけ返す経路 */}
                  <img
                    src={mediaUrls[key]}
                    alt={`画像 ${index + 1}`}
                    className="aspect-square w-full bg-muted object-cover"
                  />
                </button>
              </li>
            ))}
          </ul>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
);

const MediaGrid = ({
  projectUid,
  mediaStorageKeys,
  cardMediaKey,
  bodyMediaKeys,
  mediaUrls,
  resumesUsingMedia,
  deleteMedia,
  addMedia,
}: Props) => (
  <div className="flex flex-col gap-3">
    <h4 className="text-small font-medium">この実績の画像</h4>
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {mediaStorageKeys.map((key, index) => (
        <MediaItem
          key={key}
          projectUid={projectUid}
          storageKey={key}
          label={`画像 ${index + 1}`}
          url={mediaUrls[key]}
          isCard={key === cardMediaKey}
          inBody={bodyMediaKeys.includes(key)}
          resumeTitles={resumesUsingMedia[key] ?? []}
          deleteMedia={deleteMedia}
        />
      ))}
      <AddMediaTile projectUid={projectUid} addMedia={addMedia} />
    </ul>
    {mediaStorageKeys.length === 0 && (
      <p className="text-caption text-muted-foreground">
        本文の入力に画像を落とすか貼っても、ここに足されます
      </p>
    )}
  </div>
);

/** コピーしたことを出しておく長さ（ミリ秒） */
const COPIED_MS = 2000;

/**
 * 一覧の画像 1 枚。画像ごとの操作は右上の「…」のメニューにまとめる（HIG の Pull-down buttons、
 * https://developer.apple.com/design/human-interface-guidelines/pull-down-buttons ）。
 * 画像は切り抜かずに収め、横長のスクリーンショットも見分けられるようにする
 */
const MediaItem = ({
  projectUid,
  storageKey,
  label,
  url,
  isCard,
  inBody,
  resumeTitles,
  deleteMedia,
}: {
  projectUid: string;
  storageKey: string;
  label: string;
  url: string | undefined;
  isCard: boolean;
  inBody: boolean;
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
    navigator.clipboard.writeText(mediaMarkOf(storageKey as MediaStorageKey)).then(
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
          className={cn('block rounded-xl', FOCUS)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- オーナーにだけ返す経路 */}
          <img
            src={url}
            alt={label}
            loading="lazy"
            className="aspect-video w-full rounded-xl bg-muted object-contain ring-1 ring-border"
          />
        </a>
        <Menu.Root>
          <Menu.Trigger
            aria-label={`${label}の操作`}
            className={cn(
              'glass absolute top-1.5 right-1.5 flex size-8 items-center justify-center rounded-full text-small',
              FOCUS,
            )}
          >
            <span aria-hidden>…</span>
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner sideOffset={6} align="end" className="z-50">
              <Menu.Popup className="glass min-w-44 rounded-2xl p-1.5 text-small outline-none">
                <Menu.Item onClick={copyMark} className={MENU_ITEM}>
                  本文の印をコピー
                </Menu.Item>
                <Menu.Item
                  onClick={() => setDeleting(true)}
                  className={cn(MENU_ITEM, 'text-destructive')}
                >
                  削除…
                </Menu.Item>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
        {/* 知らせは画像に重ね、下の段を押し下げない */}
        <span
          aria-live="polite"
          className={cn(
            'pointer-events-none absolute bottom-1.5 left-1.5 rounded-full text-caption',
            copied && 'glass px-2.5 py-1',
          )}
        >
          {copied === 'copied' && '印をコピーしました'}
          {copied === 'failed' && 'コピーできませんでした'}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-1 text-caption">
        {isCard && (
          <span className="rounded-full bg-tint/12 px-2 py-0.5 font-medium text-tint">
            代表画像
          </span>
        )}
        <span
          className={cn(
            'rounded-full px-2 py-0.5',
            inBody ? 'bg-foreground/6' : 'text-muted-foreground ring-1 ring-border',
          )}
        >
          {inBody ? '本文で使用中' : '本文で未使用'}
        </span>
      </div>
      <DeleteMediaDialog
        open={deleting}
        onOpenChange={setDeleting}
        projectUid={projectUid}
        storageKey={storageKey}
        label={label}
        resumeTitles={resumeTitles}
        deleteMedia={deleteMedia}
      />
    </li>
  );
};

const MENU_ITEM =
  'flex cursor-default items-center rounded-xl px-3 py-1.5 outline-none select-none data-[highlighted]:bg-tint data-[highlighted]:text-tint-foreground';

/**
 * 画像を 1 枚消す確認。画像のメニューの「削除…」で開く。確認は AlertDialog で出し、初めのフォーカスは
 * 「やめる」に置く（HIG の Alerts、https://developer.apple.com/design/human-interface-guidelines/alerts ）。
 * 職務経歴書の本文で使う画像なら、その題を確認に出す。本文と職務経歴書に残った印は書き換えない
 */
const DeleteMediaDialog = ({
  open,
  onOpenChange,
  projectUid,
  storageKey,
  label,
  resumeTitles,
  deleteMedia,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectUid: string;
  storageKey: string;
  label: string;
  resumeTitles: string[];
  deleteMedia: Props['deleteMedia'];
}) => {
  const [result, formAction] = useActionState(deleteMedia, null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const message =
    result?.status === 'forbidden'
      ? FORBIDDEN_MESSAGE
      : result?.status === 'invalid'
        ? result.errors[DELETE_MEDIA_FIELD] === 'media-not-owned'
          ? 'この実績の画像だけを削除できます'
          : '画像を削除できませんでした'
        : null;

  return (
    <>
      <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
        <AlertDialog.Portal>
          <AlertDialog.Backdrop className="fixed inset-0 z-50 bg-foreground/20" />
          <AlertDialog.Popup
            initialFocus={cancelRef}
            className="fixed top-1/2 left-1/2 z-50 flex w-80 max-w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col gap-3 rounded-2xl bg-background p-4 shadow-lg ring-1 ring-border outline-none"
          >
            <AlertDialog.Title className="text-small font-medium">
              {label}を削除しますか
            </AlertDialog.Title>
            <AlertDialog.Description className="text-small text-muted-foreground">
              削除すると戻せません。
              {resumeTitles.length > 0 &&
                `次の職務経歴書の本文で使っています: ${resumeTitles.join('、')}`}
            </AlertDialog.Description>
            <form action={formAction} className="flex justify-end gap-2">
              <input type="hidden" name={PROJECT_UID_FIELD} value={projectUid} />
              <input type="hidden" name={DELETE_MEDIA_FIELD} value={storageKey} />
              <AlertDialog.Close ref={cancelRef} className={BUTTON}>
                やめる
              </AlertDialog.Close>
              <SubmitButton className={cn(BUTTON, 'text-destructive')}>削除する</SubmitButton>
            </form>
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
const AddMediaTile = ({
  projectUid,
  addMedia,
}: {
  projectUid: string;
  addMedia: Props['addMedia'];
}) => {
  const [result, formAction] = useActionState(addMedia, null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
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
  };

  const choose = (picked: File | undefined) => {
    setLocalError(null);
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
    if (inputRef.current && files.length > 0) inputRef.current.files = files;
    choose(files[0]);
  };

  const reason = result?.status === 'invalid' ? result.errors[MEDIA_FILE_FIELD] : undefined;
  const serverError =
    result?.status === 'forbidden' ? FORBIDDEN_MESSAGE : reason && MEDIA_ERROR_MESSAGES[reason];
  const message = localError ?? serverError;

  return (
    <li className="flex flex-col gap-1.5">
      <form action={formAction} className="flex flex-col gap-1.5">
        <input type="hidden" name={PROJECT_UID_FIELD} value={projectUid} />
        {/* 入力は隠して残し、選んだファイルをそのまま送る */}
        <input
          ref={inputRef}
          type="file"
          name={MEDIA_FILE_FIELD}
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
              className="aspect-video w-full rounded-xl bg-muted object-contain ring-2 ring-tint"
            />
            <p className="truncate text-caption text-muted-foreground" title={file.name}>
              {file.name}
            </p>
            <label className="flex items-center gap-2 text-small">
              <input
                type="checkbox"
                name={AS_CARD_IMAGE_FIELD}
                value="1"
                className={cn('size-4 accent-tint', FOCUS)}
              />
              代表画像にする
            </label>
            <div className="flex flex-wrap gap-2">
              <SubmitButton
                className={cn(BUTTON, 'bg-tint text-tint-foreground ring-0 hover:bg-tint/90')}
              >
                足す
              </SubmitButton>
              <button type="button" onClick={clear} className={BUTTON}>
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
              'flex aspect-video w-full cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl border border-dashed border-border px-2 text-center text-muted-foreground hover:bg-foreground/5',
              'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring',
              dragging && 'border-tint bg-tint/8 text-tint',
            )}
          >
            <span aria-hidden className="text-heading-2 leading-none">
              ＋
            </span>
            <span className="text-small font-medium">画像を足す</span>
            <span id={hintId} className="flex flex-col text-caption">
              <span>落とすか押して選ぶ</span>
              <span>{MAX_MB} MB まで</span>
            </span>
          </label>
        )}
        {message && <FormAlert>{message}</FormAlert>}
      </form>
    </li>
  );
};
