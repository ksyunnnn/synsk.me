'use client';

import { DraftSavedNotice, noteDraftKey } from '@/features/note/components/draft-retention';

/**
 * 保存できたことの知らせ。続けて保存すると同じ `?saved=1` の画面へ移り、`DraftSavedNotice` が
 * 置き直されず、送った書きかけを消さない。保存した版の uid ごとに置き直す
 */
export const NoteSavedNotice = ({
  noteUid,
  revisionUid,
  className,
}: {
  noteUid: string;
  revisionUid: string;
  className?: string;
}) => (
  <DraftSavedNotice
    key={revisionUid}
    storageKeys={[noteDraftKey(), noteDraftKey(noteUid)]}
    className={className}
  />
);
