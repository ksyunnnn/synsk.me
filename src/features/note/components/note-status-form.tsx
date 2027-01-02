'use client';

import {
  NOTE_DESCRIPTION_MAX_LENGTH,
  NOTE_DESCRIPTION_MIN_LENGTH,
} from '@/features/note/domain/note';
import { AlertDialog } from '@base-ui/react/alert-dialog';
import { useActionState, useRef, useState } from 'react';
import { hasUnsavedInput, noteDraftKey } from '@/features/note/components/draft-retention';
import {
  NOTE_STATUS_LABELS,
  NOTE_UID_FIELD,
  type NoteFormResult,
  type NoteStatus,
} from '@/features/note/domain/note';
import { useLatestResult, useNotifySaved } from '@/shared/components/dash-toast';
import { FORBIDDEN_MESSAGE, FormAlert } from '@/shared/components/form-alert';
import { SubmitButton } from '@/shared/components/submit-button';

/**
 * note の公開と下書きに戻すの操作（specs/003-note/contracts/dash.md）。開いたときの版は送らず、
 * その時点の最も新しい版を公開する（FR-011、plan.md の U6）。Server Action は props で受け取る。
 *
 * 押すとすぐ訪問者に見えるので、初めて公開するときは確かめる。保存していない入力は公開されないので、
 * あれば公開の前に知らせる。JavaScript が動く前は、どちらも確かめない
 */

type StatusAction = (state: NoteFormResult | null, formData: FormData) => Promise<NoteFormResult>;

type Props = {
  noteUid: string;
  status: NoteStatus;
  slug: string;
  /** 一度でも公開したか。初めて公開するときだけ確かめる */
  hasBeenPublished: boolean;
  /** 開いたときの最も新しい版。保存していない入力があるかを、その版の入力で確かめる */
  openedRevisionUid: string;
  /** 公開した版より新しい版があるか */
  hasUnpublishedRevision: boolean;
  publishAction: StatusAction;
  unpublishAction: StatusAction;
};

const MESSAGES = {
  forbidden: FORBIDDEN_MESSAGE,
  untitled: '題が空の版は公開できません。題を入力して保存してから公開してください',
  description: `説明文が ${NOTE_DESCRIPTION_MIN_LENGTH}〜${NOTE_DESCRIPTION_MAX_LENGTH} 文字でない版は公開できません。直すか空にして保存してから公開してください`,
  failed: '状態を変えられませんでした',
} as const;

const BUTTON =
  'rounded-md border border-dash-separator px-4 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dash-focus';

const messageOf = (result: NoteFormResult | null) => {
  if (!result || result.status === 'saved') return null;
  if (result.status === 'forbidden') return MESSAGES.forbidden;
  if (result.status === 'invalid' && result.errors.title === 'missing') return MESSAGES.untitled;
  if (result.status === 'invalid' && result.errors.description) return MESSAGES.description;
  return MESSAGES.failed;
};

export const NoteStatusForm = ({
  noteUid,
  status,
  slug,
  hasBeenPublished,
  openedRevisionUid,
  hasUnpublishedRevision,
  publishAction,
  unpublishAction,
}: Props) => {
  const sectionRef = useRef<HTMLElement>(null);
  const publishFormRef = useRef<HTMLFormElement>(null);
  /** 保存した版を公開すると決めたか。次の送信だけ、確かめずに通す */
  const confirmedRef = useRef(false);
  const [asking, setAsking] = useState(false);
  /** 確かめる画面を開いた時点で、保存していない入力があったか。閉じる動きの間も文言を変えない */
  const [isUnsaved, setIsUnsaved] = useState(false);
  const [publishResult, publish] = useActionState(publishAction, null);
  const [unpublishResult, unpublish] = useActionState(unpublishAction, null);
  useNotifySaved(publishResult, '公開しました', sectionRef);
  useNotifySaved(unpublishResult, '下書きに戻しました', sectionRef);
  const message = messageOf(useLatestResult(publishResult, unpublishResult));

  return (
    <section ref={sectionRef} aria-labelledby="note-status-heading" className="flex flex-col gap-3">
      <h2 id="note-status-heading" className="text-dash-heading-2">
        状態: {NOTE_STATUS_LABELS[status]}
      </h2>
      {hasUnpublishedRevision && (
        <p>
          <strong>未公開の変更あり</strong>
          <span className="block text-sm text-dash-text-secondary">
            保存した内容は、公開し直すまで訪問者に出ません
          </span>
        </p>
      )}
      {message && <FormAlert>{message}</FormAlert>}
      <div className="flex flex-wrap gap-3">
        <form
          ref={publishFormRef}
          action={publish}
          onSubmit={(event) => {
            const confirmed = confirmedRef.current;
            confirmedRef.current = false;
            const unsaved = hasUnsavedInput(noteDraftKey(noteUid), openedRevisionUid);
            if (confirmed || (hasBeenPublished && !unsaved)) return;
            event.preventDefault();
            setIsUnsaved(unsaved);
            setAsking(true);
          }}
        >
          <input type="hidden" name={NOTE_UID_FIELD} value={noteUid} />
          <SubmitButton className={BUTTON}>
            {status === 'published' ? '最も新しい版で公開し直す' : '最も新しい版を公開する'}
          </SubmitButton>
        </form>
        {status === 'published' && (
          <form action={unpublish}>
            <input type="hidden" name={NOTE_UID_FIELD} value={noteUid} />
            <SubmitButton className={BUTTON}>下書きに戻す</SubmitButton>
          </form>
        )}
      </div>
      <AlertDialog.Root open={asking} onOpenChange={setAsking}>
        <AlertDialog.Portal className="palette-dash">
          <AlertDialog.Backdrop className="fixed inset-0 z-50 bg-dash-text/30" />
          <AlertDialog.Popup className="fixed top-1/2 left-1/2 z-50 flex w-[min(28rem,calc(100vw-2rem))] -translate-1/2 flex-col gap-4 rounded-2xl bg-dash-surface p-6 shadow-lg outline-none">
            <AlertDialog.Title className="font-bold">
              {isUnsaved ? '保存していない変更があります' : 'この note を公開しますか？'}
            </AlertDialog.Title>
            <AlertDialog.Description className="text-sm text-dash-text-secondary">
              {isUnsaved && (
                <span className="block">
                  公開されるのは、最後に保存した内容です。今の変更も公開するには、戻って保存してから公開してください
                </span>
              )}
              {!hasBeenPublished && (
                <span className="block">
                  すぐに訪問者に見えるようになります。公開すると、識別子「{slug}」は変えられません
                </span>
              )}
            </AlertDialog.Description>
            <div className="flex flex-wrap justify-end gap-3">
              <button
                type="button"
                className={BUTTON}
                onClick={() => {
                  confirmedRef.current = true;
                  setAsking(false);
                  publishFormRef.current?.requestSubmit();
                }}
              >
                {isUnsaved ? '保存済みの内容を公開する' : '公開する'}
              </button>
              <AlertDialog.Close className={`${BUTTON} font-medium`}>編集に戻る</AlertDialog.Close>
            </div>
          </AlertDialog.Popup>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </section>
  );
};
