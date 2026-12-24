/**
 * 作り物の media の行を D1 に入れる道具。値はすべて作り物。
 * 画像は実績・職歴・activity・note のどれか 1 つに属する
 */

export type MediaOwner =
  { projectId: number } | { careerId: number } | { activityId: number } | { noteId: number };

export type MediaRowInput = {
  storageKey?: string;
  size?: number;
  /** 属する行の代表画像にする。職歴は代表画像を持たない */
  asCard?: boolean;
};

type OwnerColumn = 'project_id' | 'career_id' | 'activity_id' | 'note_id';

const ownerColumn = (owner: MediaOwner): [OwnerColumn, number] => {
  if ('projectId' in owner) return ['project_id', owner.projectId];
  if ('careerId' in owner) return ['career_id', owner.careerId];
  if ('activityId' in owner) return ['activity_id', owner.activityId];
  return ['note_id', owner.noteId];
};

export const insertMedia = async (
  db: D1Database,
  owner: MediaOwner,
  { storageKey = crypto.randomUUID(), size = 0, asCard = false }: MediaRowInput = {},
): Promise<{ id: number; storageKey: string }> => {
  const [column, ownerId] = ownerColumn(owner);
  if (asCard && column === 'career_id') throw new Error('職歴は代表画像を持たない');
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
    const { meta } = await db.prepare(sql).bind(row.id, ownerId).run();
    if (meta.changes === 0) throw new Error(`${column} が ${ownerId} の行を代表画像にできなかった`);
  }
  return { id: row.id, storageKey };
};

/** 実績の画像を、本文の傍らに並べる画像にする。渡した順に position を 0 から振る */
export const insertProjectImages = async (
  db: D1Database,
  projectId: number,
  images: { mediaId: number; alt?: string; caption?: string | null }[],
) => {
  for (const [position, { mediaId, alt = '作り物の図', caption = null }] of images.entries()) {
    await db
      .prepare(
        'INSERT INTO project_image (project_id, media_id, position, alt, caption) VALUES (?, ?, ?, ?, ?)',
      )
      .bind(projectId, mediaId, position, alt, caption)
      .run();
  }
};

/** 置き場に作り物の画像を置く。行は insertMedia で入れる */
export const putMediaObject = (
  bucket: R2Bucket,
  storageKey: string,
  bytes: ArrayBuffer | Uint8Array,
  contentType = 'image/png',
) => bucket.put(storageKey, bytes, { httpMetadata: { contentType } });
