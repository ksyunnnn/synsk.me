-- Lighthouse が測るトップページに出す行。値はすべて作り物。
-- 件数と画像の有無、題の長さは、2026-12-30 の本番でトップに選ばれていた行（画像つきの実績 12、画像なしの
-- 実績 5、画像つきの note 1、外部アクティビティ 6）に合わせた。Spotify のジャケットは外部への通信になるため出さない。
-- 画像の本体は scripts/prepare-lighthouse.mjs が置き、本番の平均（347 KB）より軽い 119 KB のものを使い回す。
-- 行や画像を変えると、main の値と比べられなくなる
INSERT INTO organization (id, name, name_masked) VALUES (100, '作り物株式会社', 'ある会社');

WITH RECURSIVE n (i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 17)
INSERT INTO project (id, organization_id, slug, title, title_masked, started_on, ended_on, is_masked, status, is_featured)
SELECT i, 100, printf('lighthouse-project-%02d', i),
  CASE WHEN i <= 12 THEN printf('作り物の業務システムの設計と開発を担当した実績 %02d', i)
  ELSE printf('作り物の業務システムの画面の設計と開発を担当し、運用まで続けた実績 %02d', i) END,
  '業務システムの開発', printf('20%02d-04-01', 8 + i), printf('20%02d-03-31', 9 + i), 0, 'published', 1
FROM n;

INSERT INTO project_kind (project_id, kind, position) SELECT id, 'develop', 0 FROM project;

INSERT INTO media (project_id, storage_key, size)
SELECT id, printf('00000000-0000-4000-8000-%012d', id), 119219 FROM project WHERE id <= 12;
UPDATE project SET card_media_id = (SELECT id FROM media WHERE project_id = project.id) WHERE id <= 12;

WITH RECURSIVE n (i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 6)
INSERT INTO activity (source, external_id, url, title, published_at, is_featured)
SELECT 'zenn', printf('lighthouse-%d', i), printf('https://example.com/articles/%d', i),
  printf('作り物の記事の題を、実際の長さに近づけて書いたもの %d', i), printf('2026-0%d-10T00:00:00.000Z', i), 1
FROM n;

INSERT INTO note (id, slug) VALUES (1, 'lighthouse-note');
INSERT INTO note_revision (note_id, title, description, body)
VALUES (1, '作り物の note の題', '作り物の note の説明', '作り物の本文');
INSERT INTO media (note_id, storage_key, size) VALUES (1, '00000000-0000-4000-8000-000000000100', 119219);
UPDATE note SET status = 'published', is_featured = 1, published_at = '2026-11-01T00:00:00.000Z',
  published_revision_id = (SELECT id FROM note_revision WHERE note_id = 1),
  card_image = 'media', card_media_id = (SELECT id FROM media WHERE note_id = 1);
