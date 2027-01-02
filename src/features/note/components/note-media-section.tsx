'use client';

import { useRouter } from 'next/navigation';
import { useRef } from 'react';
import {
  AS_CARD_IMAGE_FIELD,
  CARD_IMAGE_FIELD,
  NOTE_UID_FIELD,
  toCardImageValue,
  type CardImageFormResult,
} from '@/features/note/domain/note';
import { useNotify } from '@/shared/components/dash-toast';
import { FORBIDDEN_MESSAGE } from '@/shared/components/form-alert';
import { MediaSection } from '@/shared/components/media-section';
import { MEDIA_ERROR_MESSAGES } from '@/shared/components/media-upload-form';
import { MEDIA_FILE_FIELD, type MediaFormResult } from '@/shared/domain/media';

/**
 * note の画像の区画（FR-024・FR-025）。見た目と操作は実績と同じ `MediaSection` が持ち、ここは
 * Server Action に送る値と、誤りの文言を持つ。本文に画像を入れるのは本文の入力（`NoteBodyField`）。
 * 代表画像を選ばない note は、note 用のサイト共通の画像を使う。画像を 1 枚ずつ消す操作は持たない
 */

type Props = {
  noteUid: string;
  /** この note の画像の置き場のキー。足した順 */
  mediaStorageKeys: string[];
  cardMediaKey: string | null;
  /** 保存した本文が指す画像の置き場のキー */
  bodyMediaKeys: string[];
  /** 画像の `src` の前に付ける、オーナーだけが通る経路 */
  mediaBase: string;
  changeCardImage: (
    state: CardImageFormResult | null,
    formData: FormData,
  ) => Promise<CardImageFormResult>;
  addMedia: (
    formData: FormData,
  ) => Promise<{ status: 'added'; storageKey: string } | MediaFormResult>;
};

export const NoteMediaSection = ({
  noteUid,
  mediaStorageKeys,
  cardMediaKey,
  bodyMediaKeys,
  mediaBase,
  changeCardImage,
  addMedia,
}: Props) => {
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);
  const notify = useNotify();

  return (
    <div ref={ref}>
      <MediaSection
        ownerName=" note "
        heading="h3"
        noCardLabel="サイト共通の画像を使います"
        mediaStorageKeys={mediaStorageKeys}
        cardMediaKey={cardMediaKey}
        bodyMediaKeys={bodyMediaKeys}
        mediaUrls={Object.fromEntries(mediaStorageKeys.map((key) => [key, `${mediaBase}/${key}`]))}
        changeCardImage={async (storageKey) => {
          const formData = new FormData();
          formData.append(NOTE_UID_FIELD, noteUid);
          formData.append(
            CARD_IMAGE_FIELD,
            toCardImageValue(
              storageKey === null ? { kind: 'site' } : { kind: 'media', storageKey },
            ),
          );
          const result = await changeCardImage(null, formData);
          if (result?.status === 'forbidden') return FORBIDDEN_MESSAGE;
          if (result?.status === 'saved') notify('代表画像を変えました', ref.current);
          if (result?.status !== 'invalid') return null;
          return result.errors[CARD_IMAGE_FIELD] === 'media-not-owned'
            ? 'この note の画像だけを代表画像に選べます'
            : '代表画像を選び直してください';
        }}
        addMedia={async (file, asCardImage) => {
          const formData = new FormData();
          formData.append(NOTE_UID_FIELD, noteUid);
          formData.append(MEDIA_FILE_FIELD, file);
          if (asCardImage) formData.append(AS_CARD_IMAGE_FIELD, '1');
          const result = await addMedia(formData);
          if (result?.status === 'forbidden') return FORBIDDEN_MESSAGE;
          if (result?.status === 'invalid')
            return MEDIA_ERROR_MESSAGES[result.errors[MEDIA_FILE_FIELD] ?? 'empty'];
          // 画面を移らないので、足した画像を一覧と本文の入力に出す
          router.refresh();
          notify('画像を足しました', ref.current);
          return null;
        }}
      />
    </div>
  );
};
