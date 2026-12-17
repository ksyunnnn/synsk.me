-- note の拍手の数の表を作る（specs/003-note の FR-035〜FR-037、issue #458）。書き方の決まりは 0003 の冒頭にある。
--
-- 訪問者がログインせずに書く表である。オーナーだけが書く note の行に列を足さず、表を分ける。
-- 行は note ごとに 1 つで、初めて拍手を受けたときに作る。行の無い note の拍手の数は 0 である。
-- 送った人は持たない。下書きに戻しても、削除して元に戻しても、行は消さない。
-- note を完全に消すときは、同じトランザクションで note より先に消す（FR-017）
CREATE TABLE note_clap (
  -- 拍手を受けた note。note ごとに 1 行
  note_id INTEGER PRIMARY KEY REFERENCES note (id),
  -- 受けた拍手の数。行を作るのは 1 回目の拍手なので 1 から始まる
  count INTEGER NOT NULL CHECK (count >= 1)
) STRICT;
