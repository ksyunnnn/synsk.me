-- 実績の担当（開発の仕事のうち、オーナーがどこを受け持ったか）を持つ表を足す（issue #473）。
-- 書き方の決まりは 0003 の冒頭にある。
--
-- 担当は実績ごとに 0 個以上で、1 行に 1 つ持つ。出す順は値ごとに決まっているので、順番の列は持たない。
-- 種類に develop を持つ実績だけが担当を持つことは、アプリケーションが守る
-- （specs/001-career-and-project/spec.md の FR-047）
CREATE TABLE project_responsibility (
  project_id INTEGER NOT NULL REFERENCES project (id),
  -- planning: 企画、design: デザイン、frontend: フロントエンド、backend: バックエンド、
  -- operation: 運用、lead: リード
  responsibility TEXT NOT NULL
    CHECK (responsibility IN ('planning', 'design', 'frontend', 'backend', 'operation', 'lead')),
  PRIMARY KEY (project_id, responsibility)
) STRICT;
