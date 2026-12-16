import type { NoteRevisionSummary } from '@/features/note/domain/note';
import { TextLink } from '@/shared/components/text-link';
import { routes } from '@/shared/routes';

/**
 * note の版の一覧（FR-008、specs/003-note/contracts/dash.md）。保存した日時の新しい順に並べ、
 * 最も新しい版と公開した版に印を付ける。公開した版の印は、note が今訪問者に見えるとき（公開で、
 * 削除していない）だけ付ける。下書きに戻した note も削除した note も公開した版を残す（FR-014・FR-016）
 * が、印があると、訪問者に見えない note の版を見せていると読めるため。各版は過去の版の画面へのリンク
 */

/** 保存した日時を、日本の時刻で出す。版の一覧と過去の版の画面で同じ形にする */
export const formatSavedAt = (createdAt: string) =>
  new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Tokyo',
    dateStyle: 'medium',
    timeStyle: 'medium',
  }).format(new Date(createdAt));

export const NoteRevisionList = ({
  noteUid,
  isNoteVisibleToVisitors,
  revisions,
}: {
  noteUid: string;
  /** `isVisibleToVisitors` の値 */
  isNoteVisibleToVisitors: boolean;
  revisions: NoteRevisionSummary[];
}) => (
  <ol className="flex flex-col gap-3">
    {revisions.map((revision) => (
      <li key={revision.uid} className="flex flex-col">
        <TextLink href={routes.dash.notes.revision(noteUid, revision.uid)}>
          <time dateTime={revision.createdAt}>{formatSavedAt(revision.createdAt)}</time>
        </TextLink>
        <span className="text-sm text-dash-text-secondary">
          {revision.title || '（題なし）'}
          {revision.isLatest && '・最も新しい版'}
          {isNoteVisibleToVisitors && revision.isPublished && '・公開した版'}
        </span>
      </li>
    ))}
  </ol>
);
