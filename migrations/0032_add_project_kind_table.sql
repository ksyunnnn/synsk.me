-- 1 件の実績に、オーナーがした行為（project.kind の 4 値）を複数持てるようにする（issue #429）。
-- 書き方の決まりは 0003 の冒頭にある。
--
-- 行為は表 project_kind に、実績ごとに 1 行ずつ持つ。position はオーナーが入力した順で、0 から数える。
-- 同じ実績に同じ行為を 2 回持たず、同じ順番を 2 つ持たない。1 件の実績が行為を 1 つ以上持つことは、
-- アプリケーションが守る。
-- 既にある実績は、project.kind の値を position 0 の行に移してから、project.kind を消す。
-- project.kind は自分の CHECK だけを持ち、索引・外部キー・トリガに含まれないので、ALTER TABLE DROP COLUMN
-- で消せる（https://www.sqlite.org/lang_altertable.html#altertabdropcolumn）。ビュー activity_feed は
-- project.kind を読むので、消す前に消し、後で作り直す。
-- resume_project.kind（職務経歴書に写した実績の行為）は変えない（issue #432）
CREATE TABLE project_kind (
  project_id INTEGER NOT NULL REFERENCES project (id),
  -- 値の意味は 0028 の project.kind と同じ
  kind TEXT NOT NULL CHECK (kind IN ('develop', 'host', 'talk', 'other')),
  position INTEGER NOT NULL CHECK (position >= 0),
  PRIMARY KEY (project_id, kind),
  UNIQUE (project_id, position)
) STRICT;

INSERT INTO project_kind (project_id, kind, position) SELECT id, kind, 0 FROM project;

DROP VIEW activity_feed;

ALTER TABLE project DROP COLUMN kind;

-- 0031 と同じビュー。変えたのは実績の腕の project_kind で、position がいちばん小さい行為を出す
-- （複数の行為を出すのは issue #432）。ほかの列と腕の意味は 0013・0016・0017・0018・0022・0026・0027・
-- 0031 の注釈のとおり
CREATE VIEW activity_feed AS
SELECT
  'career' AS item_type,
  c.id AS item_number,
  c.started_on AS sort_at,
  c.is_masked AS is_masked,
  CAST(NULL AS TEXT) AS title,
  CAST(NULL AS TEXT) AS title_masked,
  CAST(CASE WHEN c.is_masked = 0 THEN o.name END AS TEXT) AS organization_name,
  CAST(CASE WHEN c.is_masked = 1 THEN o.name_masked END AS TEXT) AS organization_name_masked,
  c.role AS role,
  CAST(NULL AS TEXT) AS project_kind,
  c.started_on AS started_on,
  c.ended_on AS ended_on,
  CAST(NULL AS TEXT) AS description,
  CAST(NULL AS TEXT) AS source,
  CAST(NULL AS TEXT) AS source_kind,
  CAST(NULL AS TEXT) AS url,
  CAST(NULL AS TEXT) AS created_at,
  CAST(NULL AS TEXT) AS published_at,
  CAST(NULL AS TEXT) AS slug,
  CAST(NULL AS TEXT) AS card_storage_key,
  CAST(NULL AS TEXT) AS image_url,
  CAST(0 AS INTEGER) AS is_featured
FROM career AS c
JOIN organization AS o ON o.id = c.organization_id
WHERE c.status = 'published' AND (c.is_masked = 0 OR o.name_masked IS NOT NULL)
UNION ALL
SELECT
  'project' AS item_type,
  p.id AS item_number,
  p.started_on AS sort_at,
  p.is_masked AS is_masked,
  CAST(CASE WHEN p.is_masked = 0 THEN p.title END AS TEXT) AS title,
  CAST(CASE WHEN p.is_masked = 1 THEN p.title_masked END AS TEXT) AS title_masked,
  CAST(CASE WHEN p.is_masked = 0 THEN o.name END AS TEXT) AS organization_name,
  CAST(CASE WHEN p.is_masked = 1 THEN o.name_masked END AS TEXT) AS organization_name_masked,
  CAST(NULL AS TEXT) AS role,
  (SELECT pk.kind FROM project_kind AS pk WHERE pk.project_id = p.id ORDER BY pk.position LIMIT 1) AS project_kind,
  p.started_on AS started_on,
  p.ended_on AS ended_on,
  CAST(NULL AS TEXT) AS description,
  CAST(NULL AS TEXT) AS source,
  CAST(NULL AS TEXT) AS source_kind,
  CAST(NULL AS TEXT) AS url,
  CAST(NULL AS TEXT) AS created_at,
  CAST(NULL AS TEXT) AS published_at,
  p.slug AS slug,
  CAST(CASE WHEN p.is_masked = 0 THEN pm.storage_key END AS TEXT) AS card_storage_key,
  CAST(NULL AS TEXT) AS image_url,
  p.is_featured AS is_featured
FROM project AS p
JOIN organization AS o ON o.id = p.organization_id
LEFT JOIN media AS pm ON pm.id = p.card_media_id AND pm.project_id = p.id
WHERE p.status = 'published' AND (p.is_masked = 0 OR o.name_masked IS NOT NULL)
UNION ALL
SELECT
  'note' AS item_type,
  n.id AS item_number,
  CAST(strftime('%Y-%m-%dT%H:%M:%f', n.created_at, '+9 hours') AS TEXT) AS sort_at,
  CAST(0 AS INTEGER) AS is_masked,
  r.title AS title,
  CAST(NULL AS TEXT) AS title_masked,
  CAST(NULL AS TEXT) AS organization_name,
  CAST(NULL AS TEXT) AS organization_name_masked,
  CAST(NULL AS TEXT) AS role,
  CAST(NULL AS TEXT) AS project_kind,
  CAST(NULL AS TEXT) AS started_on,
  CAST(NULL AS TEXT) AS ended_on,
  r.description AS description,
  CAST(NULL AS TEXT) AS source,
  CAST(NULL AS TEXT) AS source_kind,
  CAST(NULL AS TEXT) AS url,
  n.created_at AS created_at,
  CAST(NULL AS TEXT) AS published_at,
  n.slug AS slug,
  CAST(CASE WHEN n.card_image = 'media' THEN nm.storage_key END AS TEXT) AS card_storage_key,
  CAST(NULL AS TEXT) AS image_url,
  n.is_featured AS is_featured
FROM note AS n
JOIN note_revision AS r ON r.id = n.published_revision_id AND r.note_id = n.id
LEFT JOIN media AS nm ON nm.id = n.card_media_id AND nm.note_id = n.id
WHERE n.status = 'published' AND n.deleted_at IS NULL
UNION ALL
SELECT
  'external_activity' AS item_type,
  a.id AS item_number,
  CAST(strftime('%Y-%m-%dT%H:%M:%f', a.published_at, '+9 hours') AS TEXT) AS sort_at,
  CAST(0 AS INTEGER) AS is_masked,
  a.title AS title,
  CAST(NULL AS TEXT) AS title_masked,
  CAST(NULL AS TEXT) AS organization_name,
  CAST(NULL AS TEXT) AS organization_name_masked,
  CAST(NULL AS TEXT) AS role,
  CAST(NULL AS TEXT) AS project_kind,
  CAST(NULL AS TEXT) AS started_on,
  CAST(NULL AS TEXT) AS ended_on,
  CAST(NULL AS TEXT) AS description,
  a.source AS source,
  s.kind AS source_kind,
  a.url AS url,
  CAST(NULL AS TEXT) AS created_at,
  a.published_at AS published_at,
  CAST(NULL AS TEXT) AS slug,
  CAST(NULL AS TEXT) AS card_storage_key,
  a.image_url AS image_url,
  a.is_featured AS is_featured
FROM activity AS a
JOIN activity_source AS s ON s.source = a.source
WHERE a.source <> 'life_event'
  AND NOT EXISTS (
    SELECT 1
    FROM syndication AS y
    JOIN note AS sn ON sn.id = y.note_id
    WHERE y.url = a.url AND sn.status = 'published' AND sn.deleted_at IS NULL
  )
UNION ALL
SELECT
  'life_event' AS item_type,
  l.id AS item_number,
  l.sort_at AS sort_at,
  CAST(0 AS INTEGER) AS is_masked,
  l.title AS title,
  CAST(NULL AS TEXT) AS title_masked,
  CAST(NULL AS TEXT) AS organization_name,
  CAST(NULL AS TEXT) AS organization_name_masked,
  CAST(NULL AS TEXT) AS role,
  CAST(NULL AS TEXT) AS project_kind,
  CAST(NULL AS TEXT) AS started_on,
  CAST(NULL AS TEXT) AS ended_on,
  l.description AS description,
  l.source AS source,
  ls.kind AS source_kind,
  CAST(NULL AS TEXT) AS url,
  CAST(NULL AS TEXT) AS created_at,
  CAST(NULL AS TEXT) AS published_at,
  l.slug AS slug,
  CAST(lm.storage_key AS TEXT) AS card_storage_key,
  CAST(NULL AS TEXT) AS image_url,
  CAST(0 AS INTEGER) AS is_featured
FROM activity AS l
JOIN activity_source AS ls ON ls.source = l.source
LEFT JOIN media AS lm ON lm.id = l.card_media_id AND lm.activity_id = l.id
WHERE l.source = 'life_event';
