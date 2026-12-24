-- 問い合わせの送信の記録に、一覧のページ（/activities）から来たことを残せるようにする（issue #508）。
-- 書き方の決まりは 0003 の冒頭にある。
--
-- SQLite は ALTER TABLE で CHECK を変えられないため、表を作り直す。作り直し方は 0028 と同じで、行と
-- sqlite_sequence を保つ。contact_delivery を指す表は無い。変えたのは source の CHECK の 'activities' だけ
CREATE TABLE sequence_copy AS SELECT name, seq FROM sqlite_sequence WHERE name = 'contact_delivery';

CREATE TABLE contact_delivery_copy AS SELECT * FROM contact_delivery;

DROP TABLE contact_delivery;

CREATE TABLE contact_delivery (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  -- メールの件名に載せる照合 ID。紛らわしい文字（0・O・1・I・L・U）を除いた英数字 4 文字
  reference TEXT NOT NULL UNIQUE CHECK (
    length(reference) = 4 AND reference NOT GLOB '*[^2-9A-HJKMNP-TV-Z]*'
  ),
  -- 来たページの種類。direct: 直接開いた、removed: 訪問者が外した、unverified: 確かめられなかった
  source TEXT NOT NULL CHECK (
    source IN (
      'home', 'about', 'activities', 'project', 'note', 'life-event', 'resume', 'lab',
      'direct', 'removed', 'unverified'
    )
  ),
  -- 来たページの、送ったときの題名と経路。訪問者に見せる値だけを持つ。対象のページが無ければ NULL で、
  -- どの職務経歴書かが分からなければ経路だけが NULL
  page_title TEXT,
  page_path TEXT,
  -- sending: 送る前に行を作った。送った結果を書けなかったときも、このまま残る
  status TEXT NOT NULL DEFAULT 'sending' CHECK (status IN ('sending', 'sent', 'failed')),
  -- 送れなかった理由。送信の仕組みのエラーの符号か、not-configured・unknown・rate-limited・
  -- daily-limit・sender-unknown・bot
  failure_reason TEXT,
  -- 送信の仕組みが返した、メールの ID
  external_id TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) CHECK (
    strftime('%Y-%m-%dT%H:%M:%fZ', created_at) IS created_at
  ),
  CHECK ((status = 'failed') = (failure_reason IS NOT NULL)),
  CHECK (external_id IS NULL OR status = 'sent'),
  CHECK ((page_title IS NULL) = (source IN ('direct', 'removed', 'unverified'))),
  CHECK (page_path IS NULL OR page_title IS NOT NULL)
) STRICT;

INSERT INTO contact_delivery (
  id, reference, source, page_title, page_path, status, failure_reason, external_id, created_at
)
SELECT
  id, reference, source, page_title, page_path, status, failure_reason, external_id, created_at
FROM contact_delivery_copy;

DELETE FROM sqlite_sequence WHERE name = 'contact_delivery';

INSERT INTO sqlite_sequence (name, seq) SELECT name, seq FROM sequence_copy;

DROP TABLE sequence_copy;
DROP TABLE contact_delivery_copy;

-- 24 時間の数を数えるため
CREATE INDEX contact_delivery_created_at ON contact_delivery (created_at);
