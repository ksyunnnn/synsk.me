-- 実績のページで本文の傍らに並べる画像を持つ表を足す（issue #519）。書き方の決まりは 0003 の冒頭にある。
--
-- 1 行が、並べる画像 1 枚である。画像は、オーナーがその実績の画像から選ぶ。本文の Markdown に書いた
-- 画像は本文の中に出すので、この表に入れない。代表画像（project.card_media_id）もこの表とは別に持つ。
-- 既にある実績の行は入れない。行の無い実績は、並べる画像を持たない。
-- 画像の行（media）を消すときは、同じトランザクションで、この表の行を先に消す
CREATE TABLE project_image (
  project_id INTEGER NOT NULL REFERENCES project (id),
  -- 並べる画像。この実績が持つ media だけを指す（下の複合の外部キー）
  media_id INTEGER NOT NULL,
  -- 実績の中での順。0 から始まる
  position INTEGER NOT NULL CHECK (position >= 0),
  -- 画像を見られない人に、画像の代わりに伝える文
  alt TEXT NOT NULL CHECK (trim(alt) <> ''),
  -- 画像に添える文。無ければ NULL
  caption TEXT CHECK (trim(caption) <> ''),
  -- 1 つの実績に同じ画像を 2 度並べない
  PRIMARY KEY (project_id, media_id),
  UNIQUE (project_id, position),
  FOREIGN KEY (project_id, media_id) REFERENCES media (project_id, id)
) STRICT;
