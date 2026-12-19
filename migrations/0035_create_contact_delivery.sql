-- 問い合わせの送信の記録の表を作る（specs/006-contact の FR-029・FR-031、issue #467）。書き方の決まりは 0003 の冒頭にある。
--
-- 訪問者がログインせずに書く表である。届いたメールと照らし合わせることと、1 日の送信の数を数えることに使う。
-- 名前・連絡先・内容は持たない（FR-022）。送り手ごとの上限で止めた送信は、行を作らない。
CREATE TABLE contact_delivery (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  -- メールの件名に載せる照合 ID。紛らわしい文字（0・O・1・I・L・U）を除いた英数字 4 文字
  reference TEXT NOT NULL UNIQUE CHECK (
    length(reference) = 4 AND reference NOT GLOB '*[^2-9A-HJKMNP-TV-Z]*'
  ),
  -- inquiry: 相談、feedback: 感想
  kind TEXT NOT NULL CHECK (kind IN ('inquiry', 'feedback')),
  -- 来たページの種類。direct: 直接開いた、removed: 訪問者が外した、unverified: 確かめられなかった
  source TEXT NOT NULL CHECK (
    source IN (
      'home', 'about', 'project', 'note', 'life-event', 'resume', 'lab',
      'direct', 'removed', 'unverified'
    )
  ),
  -- sending: 送る前に行を作った。送った結果を書けなかったときも、このまま残る
  status TEXT NOT NULL DEFAULT 'sending' CHECK (status IN ('sending', 'sent', 'failed')),
  -- 送れなかった理由。送信の仕組みのエラーの符号か、not-configured・unknown
  failure_reason TEXT,
  -- 送信の仕組みが返した、メールの ID
  external_id TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) CHECK (
    strftime('%Y-%m-%dT%H:%M:%fZ', created_at) IS created_at
  ),
  CHECK ((status = 'failed') = (failure_reason IS NOT NULL)),
  CHECK (external_id IS NULL OR status = 'sent')
) STRICT;
