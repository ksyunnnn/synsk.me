'use client';

import { useRouter } from 'next/navigation';
import { useActionState, useEffect } from 'react';
import { NOTE_UID_FIELD } from '@/features/note/domain/note';
import { FORBIDDEN_MESSAGE, FormAlert } from '@/shared/components/form-alert';
import { MEDIA_ERROR_MESSAGES } from '@/shared/components/media-upload-form';
import { SubmitButton } from '@/shared/components/submit-button';
import {
  MEDIA_FILE_FIELD,
  MEDIA_MAX_BYTES,
  MEDIA_TYPES,
  type MediaFormResult,
} from '@/shared/domain/media';

/**
 * 本文に置かない画像を足すフォーム（FR-025 の「本文とは別に登録」）。代表画像を選ぶフォームの下に置く。
 * 本文に置く画像は、本文の入力（`NoteBodyField`）で足す。1 回の操作で 1 枚（research.md の R12）。
 * 足した後も画面を移らず、知らせをボタンのそばに出す
 */

type Result = { status: 'added'; storageKey: string } | MediaFormResult;

type Props = { action: (formData: FormData) => Promise<Result>; noteUid: string };

const MAX_MB = MEDIA_MAX_BYTES / 1024 / 1024;

export const NoteMediaForm = ({ action, noteUid }: Props) => {
  const router = useRouter();
  const [result, formAction] = useActionState(
    (_state: Result | null, formData: FormData) => action(formData),
    null,
  );
  // 足した画像を、選択肢と本文の画像の一覧に出す
  useEffect(() => {
    if (result?.status === 'added') router.refresh();
  }, [result, router]);
  const reason = result?.status === 'invalid' ? result.errors[MEDIA_FILE_FIELD] : undefined;
  const message =
    result?.status === 'forbidden' ? FORBIDDEN_MESSAGE : reason && MEDIA_ERROR_MESSAGES[reason];

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name={NOTE_UID_FIELD} value={noteUid} />
      <label className="flex flex-col gap-1">
        <span className="text-dash-small font-medium">本文に置かない画像を、選択肢に足す</span>
        <span className="text-sm text-dash-text-secondary">
          JPEG・PNG・WebP・GIF、1 枚 {MAX_MB} MB まで
        </span>
        <input
          type="file"
          name={MEDIA_FILE_FIELD}
          accept={MEDIA_TYPES.join(',')}
          className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dash-focus"
        />
      </label>
      {message && <FormAlert>{message}</FormAlert>}
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton className="rounded-md border border-dash-separator px-4 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dash-focus">
          画像を足す
        </SubmitButton>
        <p role="status" className="text-sm">
          {result?.status === 'added' ? '画像を足しました' : ''}
        </p>
      </div>
    </form>
  );
};
