'use client';

import {
  CARD_IMAGE_FIELD,
  NOTE_UID_FIELD,
  toCardImageValue,
  type CardImageFormResult,
  type VisitorNoteCardImage,
} from '@/features/note/domain/note';
import { CardImageForm } from '@/shared/components/card-image-form';

/**
 * 代表画像の出どころを選ぶフォーム（FR-024・FR-025、specs/003-note/contracts/dash.md）。
 * note 用のサイト共通の画像・その note の画像から 1 つを選ぶ。選べる画像はその note の画像だけ
 */

type Action = (
  state: CardImageFormResult | null,
  formData: FormData,
) => Promise<CardImageFormResult>;

type Props = {
  action: Action;
  noteUid: string;
  current: VisitorNoteCardImage;
  mediaStorageKeys: string[];
  /** 画像の `src` の前に付ける、オーナーだけが通る経路 */
  mediaBase: string;
};

export const NoteCardImageForm = ({
  action,
  noteUid,
  current,
  mediaStorageKeys,
  mediaBase,
}: Props) => (
  <CardImageForm
    action={action}
    field={CARD_IMAGE_FIELD}
    owner={{ field: NOTE_UID_FIELD, uid: noteUid }}
    options={[
      { value: 'site', label: 'note 用のサイト共通の画像' },
      ...mediaStorageKeys.map((storageKey, index) => ({
        value: toCardImageValue({ kind: 'media', storageKey }),
        // 本文の画像の一覧と同じ番号で呼ぶ
        label: `画像 ${index + 1}`,
        imageUrl: `${mediaBase}/${storageKey}`,
      })),
    ]}
    currentValue={toCardImageValue(current)}
    mediaNotOwnedMessage="この note の画像だけを代表画像に選べます"
    submitLabel="代表画像を変える"
  />
);
