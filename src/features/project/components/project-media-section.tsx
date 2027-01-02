'use client';

import {
  AS_CARD_IMAGE_FIELD,
  CARD_IMAGE_FIELD,
  DELETE_MEDIA_FIELD,
  NO_CARD_IMAGE,
  PROJECT_UID_FIELD,
  type CardImageFormResult,
  type DeleteMediaFormResult,
} from '@/features/project/domain/project';
import { FORBIDDEN_MESSAGE } from '@/shared/components/form-alert';
import { MediaSection } from '@/shared/components/media-section';
import { MEDIA_ERROR_MESSAGES } from '@/shared/components/media-upload-form';
import { MEDIA_FILE_FIELD, type MediaFormResult } from '@/shared/domain/media';

/**
 * 実績の画像の区画（FR-027・FR-028）。見た目と操作は `MediaSection` が持ち、ここは Server Action に
 * 送る値と、誤りの文言を持つ。Server Action は props で受け取る（ADR-0026 の依存の向き 3）。
 * 本文に画像を入れるのは本文の入力（`MediaAttachTextareaField`）。
 *
 * 区画は実績の編集フォームの中（本文の入力の下）に置く。並べる画像は編集フォームの項目なので、
 * この区画でなく `ProjectImageListField` が持つ
 */

type Props = {
  projectUid: string;
  /** この実績の画像の置き場のキー。足した順 */
  mediaStorageKeys: string[];
  cardMediaKey: string | null;
  /** 保存した本文が指す画像の置き場のキー */
  bodyMediaKeys: string[];
  /** 保存した並べる画像の置き場のキー */
  listedMediaKeys: string[];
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

export const ProjectMediaSection = ({
  projectUid,
  changeCardImage,
  addMedia,
  deleteMedia,
  ...rest
}: Props) => {
  const formDataOf = (fields: Record<string, string | Blob>) => {
    const formData = new FormData();
    formData.append(PROJECT_UID_FIELD, projectUid);
    for (const [name, value] of Object.entries(fields)) formData.append(name, value);
    return formData;
  };

  return (
    <MediaSection
      {...rest}
      ownerName="実績"
      heading="h5"
      noCardLabel="代表画像はありません"
      changeCardImage={async (storageKey) => {
        const result = await changeCardImage(
          null,
          formDataOf({ [CARD_IMAGE_FIELD]: storageKey ?? NO_CARD_IMAGE }),
        );
        if (result?.status === 'forbidden') return FORBIDDEN_MESSAGE;
        if (result?.status !== 'invalid') return null;
        return result.errors[CARD_IMAGE_FIELD] === 'media-not-owned'
          ? 'この実績の画像だけを代表画像に選べます'
          : '代表画像を選び直してください';
      }}
      addMedia={async (file, asCardImage) => {
        const result = await addMedia(
          null,
          formDataOf({
            [MEDIA_FILE_FIELD]: file,
            ...(asCardImage ? { [AS_CARD_IMAGE_FIELD]: '1' } : {}),
          }),
        );
        if (result?.status === 'forbidden') return FORBIDDEN_MESSAGE;
        if (result?.status !== 'invalid') return null;
        return MEDIA_ERROR_MESSAGES[result.errors[MEDIA_FILE_FIELD] ?? 'empty'];
      }}
      deleteMedia={async (storageKey) => {
        const result = await deleteMedia(null, formDataOf({ [DELETE_MEDIA_FIELD]: storageKey }));
        if (result?.status === 'forbidden') return FORBIDDEN_MESSAGE;
        if (result?.status !== 'invalid') return null;
        return result.errors[DELETE_MEDIA_FIELD] === 'media-not-owned'
          ? 'この実績の画像だけを削除できます'
          : '画像を削除できませんでした';
      }}
    />
  );
};
