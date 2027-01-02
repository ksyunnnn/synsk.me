import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { NoteFirstParagraphAsDescriptionForm } from '@/features/note/components/note-first-paragraph-as-description-form';
import { NoteKeepPosition } from '@/features/note/components/note-keep-position';
import { NoteMediaSection } from '@/features/note/components/note-media-section';
import { NoteRestoreForm } from '@/features/note/components/note-restore-form';
import { NoteSavedNotice } from '@/features/note/components/note-saved-notice';
import { NoteStatusForm } from '@/features/note/components/note-status-form';
import { NoteSyndicationForm } from '@/features/note/components/note-syndication-form';
import {
  NOTE_STATUS_LABELS,
  NOTE_UID_FIELD,
  hasBeenPublished,
  hasUnpublishedRevision,
  isVisibleToVisitors,
  toNoteFormValues,
} from '@/features/note/domain/note';
import {
  addNoteMedia,
  addNoteSyndication,
  changeNoteCardImage,
  changeNoteFirstParagraphAsDescription,
  publishNote,
  removeNoteSyndication,
  restoreNote,
  saveNote,
  unpublishNote,
} from '@/features/note/server/actions';
import { getKnownLinkPreviews, getNoteForEdit } from '@/features/note/server/queries';
import { DashPage } from '@/shared/components/dash-page';
import { FormSection } from '@/shared/components/form-section';
import { SavedNotice } from '@/shared/components/saved-notice';
import { TextLink } from '@/shared/components/text-link';
import { readMarkdown } from '@/shared/domain/markdown';
import { routes } from '@/shared/routes';
import { DashNoteForm } from '@/app/dash/notes/_note-form';

// 要求時のデータ（オーナーの確認と D1）を `<Suspense>` の外で読み、描画を終えてから
// 応答を返す（https://nextjs.org/docs/messages/blocking-prerender-dynamic）
export const instant = false;

export const metadata: Metadata = { title: 'note を編集する | synsk.me' };

type Flag = string | string[] | undefined;

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Partial<Record<'saved' | keyof typeof NOTICES, Flag>>>;
};

/** 操作の後に移った画面で出す知らせ。保存の知らせは書きかけを消す `NoteSavedNotice` が出す */
const NOTICES = {
  published: '公開しました',
  unpublished: '下書きに戻しました',
  restored: '元に戻しました',
  reverted: '過去の版の中身を、新しい版として保存しました',
  syndicated: '転載先を記録しました',
  unsyndicated: '転載先を外しました',
  cardImageChanged: '代表画像を変えました',
  firstParagraphChanged: '説明文が空のときの説明を変えました',
} as const;

/** 操作した位置を保ったまま見えるよう、知らせを画面の上の端に重ねる */
const FLOATING_NOTICE =
  'fixed top-4 left-1/2 z-40 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-full bg-dash-text px-5 py-2 text-dash-small text-dash-surface shadow-lg outline-none';

const Page = async ({ params, searchParams }: Props) => {
  // オーナーでなければ、note を読む前に 403 になる
  const note = await getNoteForEdit((await params).id);
  if (!note) notFound();
  const flags = await searchParams;
  const notice = (Object.keys(NOTICES) as (keyof typeof NOTICES)[]).find(
    (key) => flags[key] === '1',
  );
  const mediaBase = routes.dash.notes.previewMediaBase(note.uid);
  // 知らせを置き直す値。知らせを出す操作は、どれもこのどれかを変える。代表画像は、画面を移らずに
  // 画像を足す操作でも変わるので、代表画像の知らせだけが見る。ほかの知らせを出し直さないため
  const noticeVersion = JSON.stringify(
    notice === 'cardImageChanged'
      ? [note.cardImage, note.cardMediaStorageKey]
      : [
          note.status,
          note.deletedAt,
          note.latestRevision.uid,
          note.syndicationUrls,
          note.isFirstParagraphAsDescription,
        ],
  );

  if (note.deletedAt !== null) {
    // 削除した note は、中身を読み取りだけで出し、「元に戻す」だけを置く（contracts/dash.md）
    const { latestRevision } = note;
    return (
      <DashPage
        back={{ href: routes.dash.notes.list, label: 'note の一覧へ戻る' }}
        title="削除した note"
      >
        <p>
          この note は削除済みです。訪問者には見えません。元に戻すと、削除の前の状態（
          {NOTE_STATUS_LABELS[note.status]}）と版に戻ります
        </p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
          <dt className="font-bold">識別子</dt>
          <dd>{note.slug}</dd>
          <dt className="font-bold">題</dt>
          <dd>{latestRevision.title || '（題なし）'}</dd>
          <dt className="font-bold">説明文</dt>
          <dd>{latestRevision.description ?? ''}</dd>
          <dt className="font-bold">本文</dt>
          <dd className="whitespace-pre-wrap">{latestRevision.body}</dd>
        </dl>
        <NoteRestoreForm action={restoreNote} noteUid={note.uid} />
      </DashPage>
    );
  }

  return (
    <DashPage
      back={{ href: routes.dash.notes.list, label: 'note の一覧へ戻る' }}
      title="note を編集する"
    >
      {flags.saved === '1' && (
        <NoteSavedNotice
          noteUid={note.uid}
          revisionUid={note.latestRevision.uid}
          className={FLOATING_NOTICE}
        />
      )}
      {notice && (
        <SavedNotice key={noticeVersion} className={FLOATING_NOTICE} keepScroll hideOnInput>
          {NOTICES[notice]}
        </SavedNotice>
      )}
      <ul className="flex flex-wrap gap-x-6 gap-y-2">
        <li>
          <TextLink href={routes.dash.notes.preview(note.uid)}>
            保存した内容を、本番の見た目で確かめる
          </TextLink>
        </li>
        {isVisibleToVisitors(note) && (
          <li>
            <TextLink href={routes.note(note.slug)}>訪問者に見せるページを開く</TextLink>
          </li>
        )}
      </ul>
      <FormSection>
        <NoteStatusForm
          noteUid={note.uid}
          status={note.status}
          slug={note.slug}
          hasBeenPublished={hasBeenPublished(note)}
          openedRevisionUid={note.latestRevision.uid}
          hasUnpublishedRevision={hasUnpublishedRevision(note)}
          publishAction={publishNote}
          unpublishAction={unpublishNote}
        />
      </FormSection>
      <FormSection title="内容" id="note-content">
        {/* 保存のたびに最も新しい版が変わる。入力の初めの値と比べる版を、保存した版で描き直す（FR-021） */}
        <DashNoteForm
          key={note.latestRevision.uid}
          action={saveNote}
          initialValues={toNoteFormValues(note)}
          note={{
            uid: note.uid,
            openedRevisionUid: note.latestRevision.uid,
            hasBeenPublished: hasBeenPublished(note),
          }}
          media={{
            attach: { action: addNoteMedia, owner: { field: NOTE_UID_FIELD, uid: note.uid } },
            storageKeys: note.mediaStorageKeys,
            base: mediaBase,
            linkPreviews: await getKnownLinkPreviews(note.uid),
          }}
        />
      </FormSection>
      {/* 画像の主な使い道は本文なので、本文の次に置く */}
      <FormSection title="画像" id="note-media">
        <NoteMediaSection
          noteUid={note.uid}
          mediaStorageKeys={note.mediaStorageKeys}
          cardMediaKey={note.cardImage === 'media' ? note.cardMediaStorageKey : null}
          bodyMediaKeys={readMarkdown(note.latestRevision.body).mediaKeys}
          mediaBase={mediaBase}
          changeCardImage={changeNoteCardImage}
          addMedia={addNoteMedia}
        />
      </FormSection>
      <FormSection>
        <NoteFirstParagraphAsDescriptionForm
          action={changeNoteFirstParagraphAsDescription}
          noteUid={note.uid}
          current={note.isFirstParagraphAsDescription}
        />
      </FormSection>
      <FormSection>
        <NoteSyndicationForm
          noteUid={note.uid}
          urls={note.syndicationUrls}
          addAction={addNoteSyndication}
          removeAction={removeNoteSyndication}
        />
      </FormSection>
      <FormSection>
        <ul className="flex flex-col gap-2">
          <li>
            <TextLink href={routes.dash.notes.revisions(note.uid)}>版の一覧</TextLink>
          </li>
          <li>
            <TextLink href={routes.dash.notes.delete(note.uid)}>この note を削除する</TextLink>
          </li>
        </ul>
      </FormSection>
      <NoteKeepPosition renderId={crypto.randomUUID()} />
    </DashPage>
  );
};

export default Page;
