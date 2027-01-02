'use server';

import 'server-only';

import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { addNoteMedia as addNoteMediaUseCase } from '@/features/note/application/add-note-media';
import { addNoteSyndication as addNoteSyndicationUseCase } from '@/features/note/application/add-note-syndication';
import { changeNoteCardImage as changeNoteCardImageUseCase } from '@/features/note/application/change-note-card-image';
import { changeNoteFirstParagraphAsDescription as changeNoteFirstParagraphAsDescriptionUseCase } from '@/features/note/application/change-note-first-paragraph-as-description';
import { createNote as createNoteUseCase } from '@/features/note/application/create-note';
import { deleteNote as deleteNoteUseCase } from '@/features/note/application/delete-note';
import { publishNote as publishNoteUseCase } from '@/features/note/application/publish-note';
import { refetchLinkPreview as refetchLinkPreviewUseCase } from '@/features/note/application/refetch-link-preview';
import { removeNoteSyndication as removeNoteSyndicationUseCase } from '@/features/note/application/remove-note-syndication';
import { restoreNote as restoreNoteUseCase } from '@/features/note/application/restore-note';
import { revertNote as revertNoteUseCase } from '@/features/note/application/revert-note';
import { saveNote as saveNoteUseCase } from '@/features/note/application/save-note';
import { unpublishNote as unpublishNoteUseCase } from '@/features/note/application/unpublish-note';
import {
  AS_CARD_IMAGE_FIELD,
  CARD_IMAGE_FIELD,
  FIRST_PARAGRAPH_AS_DESCRIPTION_FIELD,
  LINK_PREVIEW_URL_FIELD,
  MEDIA_FILE_FIELD,
  NOTE_FIELDS,
  NOTE_UID_FIELD,
  OPENED_REVISION_UID_FIELD,
  REVISION_UID_FIELD,
  SYNDICATION_URL_FIELD,
  type CardImageFormResult,
  type FirstParagraphAsDescriptionFormResult,
  type LinkPreviewRefetchFormResult,
  type MediaFormResult,
  type NoteFormResult,
  type RemoveSyndicationResult,
  type RevertNoteResult,
  type SyndicationFormResult,
} from '@/features/note/domain/note';
import { createNoteDeps } from '@/features/note/server/queries';
import { findIdByUid, parseUid } from '@/shared/domain/uid';
import { getCurrentAuthor } from '@/shared/server/author';
import { readString, readValues } from '@/shared/server/form-data';
import { routes } from '@/shared/routes';

/**
 * note のフォームが呼ぶ Server Action（specs/003-note/contracts/dash.md）。`page.tsx` が読み込み、
 * フォームの部品に props で渡す（ADR-0026 の依存の向き 3）。
 *
 * どの操作も、何より先にオーナーであることを確かめる。Server Action は経路に縛られず、`/dash` の
 * 外への POST からも呼べるため（ADR-0036）。オーナーでなければ、入力した値を返さない。
 * note は uid と開いた版の uid を隠しフィールドで送る。無い・削除した note は一覧へ移す。
 *
 * 編集の画面の中で済む操作（保存を除く）は、画面を移らずに `refresh` で描き直し、`saved` を返す。
 * 移ると、見ていた位置が失われるため。保存は `?saved=1` へ移し、書きかけを消す合図にする
 */

const LIST = routes.dash.notes.list;
const editPath = (uid: string) => routes.dash.notes.row(uid);

/** 同じ画面を描き直し、できたことを返す */
const saved = (): { status: 'saved' } => {
  refresh();
  return { status: 'saved' };
};

/** フォームの uid が指す note の id。無い uid なら null。オーナーの確認の後に呼ぶ */
const resolveNote = async (formData: FormData) => {
  const deps = await createNoteDeps();
  const uid = readString(formData, NOTE_UID_FIELD);
  const id = await findIdByUid(deps.notes, uid);
  return { deps, uid, id };
};

/** note を作り、編集の画面へ移る */
export const createNote = async (
  _state: NoteFormResult | null,
  formData: FormData,
): Promise<NoteFormResult> => {
  const author = await getCurrentAuthor();
  if (!author) return { status: 'forbidden' };
  const outcome = await createNoteUseCase(
    (await createNoteDeps()).notes,
    author,
    readValues(formData, NOTE_FIELDS),
  );
  if (outcome.status === 'created') redirect(`${editPath(outcome.uid)}?saved=1`);
  return outcome;
};

/** 版を 1 つ足し、同じ画面へ移る。先に保存されていたら、入力を残して知らせる（FR-020） */
export const saveNote = async (
  _state: NoteFormResult | null,
  formData: FormData,
): Promise<NoteFormResult> => {
  const author = await getCurrentAuthor();
  if (!author) return { status: 'forbidden' };
  const { deps, uid, id } = await resolveNote(formData);
  if (id === null) redirect(LIST);

  const outcome = await saveNoteUseCase(
    deps.notes,
    author,
    id,
    readValues(formData, NOTE_FIELDS),
    readString(formData, OPENED_REVISION_UID_FIELD),
  );
  if (outcome.status === 'saved') redirect(`${editPath(uid)}?saved=1`);
  if (outcome.status === 'not-found') redirect(LIST);
  return outcome;
};

/** その時点の最も新しい版を公開する（FR-011） */
export const publishNote = async (
  _state: NoteFormResult | null,
  formData: FormData,
): Promise<NoteFormResult> => {
  const author = await getCurrentAuthor();
  if (!author) return { status: 'forbidden' };
  const { deps, id } = await resolveNote(formData);
  if (id === null) redirect(LIST);

  const outcome = await publishNoteUseCase(deps.notes, author, id, new Date().toISOString());
  if (outcome.status === 'not-found') redirect(LIST);
  return outcome.status === 'published' ? saved() : outcome;
};

/** 下書きに戻す（FR-014） */
export const unpublishNote = async (
  _state: NoteFormResult | null,
  formData: FormData,
): Promise<NoteFormResult> => {
  const author = await getCurrentAuthor();
  if (!author) return { status: 'forbidden' };
  const { deps, id } = await resolveNote(formData);
  if (id === null) redirect(LIST);

  const outcome = await unpublishNoteUseCase(deps.notes, author, id);
  if (outcome.status === 'forbidden') return outcome;
  if (outcome.status === 'not-found') redirect(LIST);
  return saved();
};

/** 削除済みの印を付け、一覧へ移る（FR-016）。確認の画面（`/dash/notes/{uid}/delete`）のフォームが呼ぶ */
export const deleteNote = async (
  _state: { status: 'forbidden' } | null,
  formData: FormData,
): Promise<{ status: 'forbidden' }> => {
  const author = await getCurrentAuthor();
  if (!author) return { status: 'forbidden' };
  const { deps, id } = await resolveNote(formData);
  if (id === null) redirect(LIST);

  const outcome = await deleteNoteUseCase(deps.notes, author, id, new Date().toISOString());
  if (outcome.status === 'forbidden') return outcome;
  redirect(outcome.status === 'deleted' ? `${LIST}?deleted=1` : LIST);
};

/** 削除済みの印を外し、編集の画面へ移る（FR-016） */
export const restoreNote = async (
  _state: { status: 'forbidden' } | null,
  formData: FormData,
): Promise<{ status: 'forbidden' }> => {
  const author = await getCurrentAuthor();
  if (!author) return { status: 'forbidden' };
  const { deps, uid, id } = await resolveNote(formData);
  if (id === null) redirect(LIST);

  const outcome = await restoreNoteUseCase(deps.notes, author, id);
  if (outcome.status === 'forbidden') return outcome;
  if (outcome.status === 'not-found') redirect(LIST);
  redirect(`${editPath(uid)}?restored=1`);
};

/**
 * 過去の版の中身を新しい版として足し、編集の画面へ移る（FR-009）。開いた後に別の画面で保存されて
 * いたら書かずに知らせる（FR-020）。戻す版がその note に無ければ一覧へ移す
 */
export const revertNote = async (
  _state: RevertNoteResult | null,
  formData: FormData,
): Promise<RevertNoteResult> => {
  const author = await getCurrentAuthor();
  if (!author) return { status: 'forbidden' };
  const { deps, uid, id } = await resolveNote(formData);
  const revisionUid = parseUid(readString(formData, REVISION_UID_FIELD));
  const openedRevisionUid = parseUid(readString(formData, OPENED_REVISION_UID_FIELD));
  if (id === null || revisionUid === null) redirect(LIST);
  if (openedRevisionUid === null) return { status: 'conflict' };

  const outcome = await revertNoteUseCase(deps.notes, author, id, revisionUid, openedRevisionUid);
  if (outcome.status === 'reverted') redirect(`${editPath(uid)}?reverted=1`);
  if (outcome.status === 'not-found') redirect(LIST);
  return outcome;
};

/** 転載先の URL を記録する（FR-031）。記録済みの URL は入力を残して知らせる */
export const addNoteSyndication = async (
  _state: SyndicationFormResult | null,
  formData: FormData,
): Promise<SyndicationFormResult> => {
  const author = await getCurrentAuthor();
  if (!author) return { status: 'forbidden' };
  const { deps, id } = await resolveNote(formData);
  if (id === null) redirect(LIST);

  const url = readString(formData, SYNDICATION_URL_FIELD);
  const outcome = await addNoteSyndicationUseCase(deps.notes, author, id, url);
  if (outcome.status === 'added') return saved();
  if (outcome.status === 'not-found') redirect(LIST);
  if (outcome.status === 'forbidden') return outcome;
  return {
    status: 'invalid',
    errors: { [SYNDICATION_URL_FIELD]: outcome.error },
    values: { [SYNDICATION_URL_FIELD]: url },
  };
};

/** 転載先の URL を外す（FR-031、research.md の R14）。フォームは URL を送る */
export const removeNoteSyndication = async (
  _state: RemoveSyndicationResult | null,
  formData: FormData,
): Promise<RemoveSyndicationResult> => {
  const author = await getCurrentAuthor();
  if (!author) return { status: 'forbidden' };
  const { deps, id } = await resolveNote(formData);
  if (id === null) redirect(LIST);

  const outcome = await removeNoteSyndicationUseCase(
    deps.notes,
    author,
    id,
    readString(formData, SYNDICATION_URL_FIELD),
  );
  if (outcome.status === 'forbidden') return outcome;
  if (outcome.status === 'not-found') redirect(LIST);
  return saved();
};

/** 代表画像の出どころを変える（FR-024・FR-025） */
export const changeNoteCardImage = async (
  _state: CardImageFormResult | null,
  formData: FormData,
): Promise<CardImageFormResult> => {
  const author = await getCurrentAuthor();
  if (!author) return { status: 'forbidden' };
  const { deps, id } = await resolveNote(formData);
  if (id === null) redirect(LIST);

  const outcome = await changeNoteCardImageUseCase(
    deps.notes,
    author,
    id,
    readString(formData, CARD_IMAGE_FIELD),
  );
  if (outcome.status === 'changed') return saved();
  if (outcome.status === 'not-found') redirect(LIST);
  if (outcome.status === 'forbidden') return outcome;
  return { status: 'invalid', errors: { [CARD_IMAGE_FIELD]: outcome.error }, values: {} };
};

/** 説明文が空のときに本文の最初の段落を説明に使うかを変える（FR-034） */
export const changeNoteFirstParagraphAsDescription = async (
  _state: FirstParagraphAsDescriptionFormResult | null,
  formData: FormData,
): Promise<FirstParagraphAsDescriptionFormResult> => {
  const author = await getCurrentAuthor();
  if (!author) return { status: 'forbidden' };
  const { deps, id } = await resolveNote(formData);
  if (id === null) redirect(LIST);

  const outcome = await changeNoteFirstParagraphAsDescriptionUseCase(
    deps.notes,
    author,
    id,
    readString(formData, FIRST_PARAGRAPH_AS_DESCRIPTION_FIELD),
  );
  if (outcome.status === 'changed') return saved();
  if (outcome.status === 'not-found') redirect(LIST);
  if (outcome.status === 'forbidden') return outcome;
  return {
    status: 'invalid',
    errors: { [FIRST_PARAGRAPH_AS_DESCRIPTION_FIELD]: 'invalid' },
    values: {},
  };
};

/**
 * 画像を 1 枚足し、置き場のキーを返す（FR-023、research.md の R12）。書いている位置を失わないよう、
 * 画面を移らない。代表画像にもする指定があれば、代表画像にする（FR-025）。本文に印を入れるのは入力の側で、本文は保存するまで書き換えない
 */
export const addNoteMedia = async (
  formData: FormData,
): Promise<{ status: 'added'; storageKey: string } | MediaFormResult> => {
  const author = await getCurrentAuthor();
  if (!author) return { status: 'forbidden' };
  const { deps, id } = await resolveNote(formData);
  if (id === null) redirect(LIST);

  const file = formData.get(MEDIA_FILE_FIELD);
  const outcome = await addNoteMediaUseCase(
    deps,
    author,
    id,
    file instanceof Blob && file.size > 0 ? file : null,
    { asCardImage: readString(formData, AS_CARD_IMAGE_FIELD) === '1' },
  );
  if (outcome.status === 'not-found') redirect(LIST);
  if (outcome.status === 'added' || outcome.status === 'forbidden') return outcome;
  return { status: 'invalid', errors: { [MEDIA_FILE_FIELD]: outcome.error }, values: {} };
};

/**
 * URL カードの参照先の情報を取り直し、見た目の確認の画面へ移る（User Story 6 の 3、FR-029）。
 * 取得の上限と内部のアドレスの検査は取得の部品の本番の値のまま。取れなければ前の情報を残し、
 * 理由を返す
 */
export const refetchLinkPreview = async (
  _state: LinkPreviewRefetchFormResult | null,
  formData: FormData,
): Promise<LinkPreviewRefetchFormResult> => {
  const author = await getCurrentAuthor();
  if (!author) return { status: 'forbidden' };
  const { deps, uid, id } = await resolveNote(formData);
  if (id === null) redirect(LIST);

  const url = readString(formData, LINK_PREVIEW_URL_FIELD);
  const outcome = await refetchLinkPreviewUseCase(deps, author, id, url, new Date().toISOString());
  if (outcome.status === 'refetched') redirect(`${editPath(uid)}/preview?refetched=1`);
  if (outcome.status === 'not-found') redirect(LIST);
  if (outcome.status === 'forbidden') return outcome;
  return {
    status: 'invalid',
    errors: { [LINK_PREVIEW_URL_FIELD]: outcome.error },
    values: { [LINK_PREVIEW_URL_FIELD]: url },
  };
};
