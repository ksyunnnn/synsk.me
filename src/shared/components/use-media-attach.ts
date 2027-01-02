'use client';

import { useRouter } from 'next/navigation';
import { useState, type ClipboardEvent, type DragEvent } from 'react';
import { FORBIDDEN_MESSAGE } from '@/shared/components/form-alert';
import { MEDIA_ERROR_MESSAGES } from '@/shared/components/media-upload-form';
import { mediaMarkOf } from '@/shared/domain/markdown';
import { MEDIA_FILE_FIELD, MEDIA_TYPES, type MediaFormResult } from '@/shared/domain/media';

/**
 * 本文の `<textarea>` に落とした・貼った・選んだ画像を置き場に置き、カーソルの位置に画像の印を
 * 入れる。使い手は実績の本文（`MediaAttachTextareaField`）と note の本文（`NoteBodyField`）
 */

type AttachAction = (
  formData: FormData,
) => Promise<{ status: 'added'; storageKey: string } | MediaFormResult>;

export type MediaAttach = {
  action: AttachAction;
  /** 持ち主を指す、送る値（例: `projectUid` とその uid） */
  owner: { field: string; uid: string };
};

const isImage = (file: File) => (MEDIA_TYPES as readonly string[]).includes(file.type);

/** 画像の印を、前後を空行で区切った 1 つの段落として、選んだ範囲に入れる */
export const insertParagraph = (element: HTMLTextAreaElement, text: string) => {
  const { selectionStart: start, selectionEnd: end, value } = element;
  const before = value.slice(0, start);
  const after = value.slice(end);
  const lead =
    before === '' || before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
  const trail =
    after === '' || after.startsWith('\n\n') ? '' : after.startsWith('\n') ? '\n' : '\n\n';
  element.setRangeText(`${lead}${text}${trail}`, start, end, 'end');
  element.dispatchEvent(new Event('input', { bubbles: true }));
};

/** 仮の印を置き換える。消されていたら何もしない */
const replaceText = (element: HTMLTextAreaElement, from: string, to: string) => {
  const index = element.value.indexOf(from);
  if (index === -1) return;
  element.setRangeText(to, index, index + from.length, 'preserve');
  element.dispatchEvent(new Event('input', { bubbles: true }));
};

const messageOf = (result: Exclude<Awaited<ReturnType<AttachAction>>, { status: 'added' }>) => {
  if (result.status === 'forbidden') return FORBIDDEN_MESSAGE;
  const reason = result.status === 'invalid' ? result.errors[MEDIA_FILE_FIELD] : undefined;
  return reason ? MEDIA_ERROR_MESSAGES[reason] : MEDIA_ERROR_MESSAGES.empty;
};

const hasFiles = (event: DragEvent) => event.dataTransfer.types.includes('Files');

/** `attach` を渡さなければ画像を受けず、落とす・貼るはブラウザの既定のままにする */
export const useMediaAttach = (
  attach: MediaAttach | undefined,
  getTextarea: () => HTMLTextAreaElement | null,
) => {
  const router = useRouter();
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const upload = async (files: File[]) => {
    const element = getTextarea();
    if (!attach || !element || files.length === 0) return;
    setUploadError(null);
    for (const file of files) {
      const placeholder = `![アップロード中: ${file.name}…]()`;
      insertParagraph(element, placeholder);
      setUploading((n) => n + 1);
      const formData = new FormData();
      formData.set(attach.owner.field, attach.owner.uid);
      formData.set(MEDIA_FILE_FIELD, file);
      try {
        const result = await attach.action(formData);
        if (result.status === 'added') {
          replaceText(element, placeholder, mediaMarkOf(result.storageKey));
        } else {
          replaceText(element, placeholder, '');
          setUploadError(messageOf(result));
        }
      } catch {
        replaceText(element, placeholder, '');
        setUploadError('画像を足せませんでした。もう一度試してください');
      } finally {
        setUploading((n) => n - 1);
      }
    }
    // 画像の一覧とプレビューに、足した画像を出す。本文の直しかけは残る
    router.refresh();
  };

  const handlers = attach && {
    onDragOver: (event: DragEvent<HTMLTextAreaElement>) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      setDragging(true);
    },
    onDragLeave: () => setDragging(false),
    onDrop: (event: DragEvent<HTMLTextAreaElement>) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      setDragging(false);
      void upload(Array.from(event.dataTransfer.files));
    },
    onPaste: (event: ClipboardEvent<HTMLTextAreaElement>) => {
      const files = Array.from(event.clipboardData.files).filter(isImage);
      // 文字を含む貼り付け（表計算の表など）は、文字として貼る
      if (files.length === 0 || event.clipboardData.types.includes('text/plain')) return;
      event.preventDefault();
      void upload(files);
    },
  };

  return { upload, dragging, uploading, uploadError, handlers };
};
