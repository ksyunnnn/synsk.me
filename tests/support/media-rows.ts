/**
 * 作り物の media の行を D1 に入れる道具。値はすべて作り物。
 * 画像は実績・activity・note のどれか 1 つに属する
 */

export type MediaOwner = { projectId: number } | { activityId: number } | { noteId: number };

export type MediaRowInput = {
  storageKey?: string;
  size?: number;
  /** 属する行の代表画像にする。note は代表画像を持たない */
  asCard?: boolean;
};

const ownerColumn = (owner: MediaOwner): ['project_id' | 'activity_id' | 'note_id', number] => {
  if ('projectId' in owner) return ['project_id', owner.projectId];
  if ('activityId' in owner) return ['activity_id', owner.activityId];
  return ['note_id', owner.noteId];
};

export const insertMedia = async (
  db: D1Database,
  owner: MediaOwner,
  { storageKey = crypto.randomUUID(), size = 0, asCard = false }: MediaRowInput = {},
): Promise<{ id: number; storageKey: string }> => {
  const [column, ownerId] = ownerColumn(owner);
  const row = await db
    .prepare(`INSERT INTO media (${column}, storage_key, size) VALUES (?, ?, ?) RETURNING id`)
    .bind(ownerId, storageKey, size)
    .first<{ id: number }>();
  if (!row) throw new Error('media に行を入れられなかった');
  if (asCard) {
    if (column === 'note_id') throw new Error('note は代表画像を持たない');
    const table = column === 'project_id' ? 'project' : 'activity';
    await db
      .prepare(`UPDATE ${table} SET card_media_id = ? WHERE id = ?`)
      .bind(row.id, ownerId)
      .run();
  }
  return { id: row.id, storageKey };
};
