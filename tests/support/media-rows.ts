/**
 * 作り物の media の行を D1 に入れる道具。値はすべて作り物。
 * 画像は実績・activity・note のどれか 1 つに属する
 */

export type MediaOwner = { projectId: number } | { activityId: number } | { noteId: number };

export type MediaRowInput = {
  storageKey?: string;
  size?: number;
  /** 属する行の代表画像にする */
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
    // note は代表画像の種類（card_image）も持ち、'media' のときだけ card_media_id を持つ
    const sql =
      column === 'note_id'
        ? "UPDATE note SET card_image = 'media', card_media_id = ? WHERE id = ?"
        : `UPDATE ${column === 'project_id' ? 'project' : 'activity'} SET card_media_id = ? WHERE id = ?`;
    await db.prepare(sql).bind(row.id, ownerId).run();
  }
  return { id: row.id, storageKey };
};
