-- note に付けるタグの表を作る（issue #484、名前の決定は ADR-0061）。書き方の決まりは 0003 の冒頭にある。
--
-- タグは、書き手が note に付ける、何についての note かを示す札である。1 つの note に何個でも付けられる。
-- 版（note_revision）の外に持ち、公開の状態と同じく note が持つ。版に戻してもタグは変わらない。
-- 同じ名前のタグは、どの note に付けても tag の 1 行を指す。どの note にも付いていない tag の行は残してよい。
-- note を完全に消すときは、同じトランザクションで note より先に note_tag を消す

-- タグ。名前だけを持ち、書き換えない
CREATE TABLE tag (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  -- タグの名前。前後に空白を持たず、入力の区切り（、 , ，）を含まない。
  -- 区切りを含むと、`、` でつないで編集の欄に出した値を読み直したときに別のタグに分かれる
  name TEXT NOT NULL UNIQUE CHECK (
    name <> ''
    AND trim(name) = name
    AND instr(name, '、') = 0
    AND instr(name, ',') = 0
    AND instr(name, '，') = 0
  ),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) CHECK (
    strftime('%Y-%m-%dT%H:%M:%fZ', created_at) IS created_at
  )
) STRICT;

-- note に付けたタグ。書き手が入力した順を position で持つ
CREATE TABLE note_tag (
  note_id INTEGER NOT NULL REFERENCES note (id),
  tag_id INTEGER NOT NULL REFERENCES tag (id),
  -- note の中での順。0 から始まる
  position INTEGER NOT NULL CHECK (position >= 0),
  -- 1 つの note に同じタグを 2 度付けない
  PRIMARY KEY (note_id, tag_id),
  UNIQUE (note_id, position)
) STRICT;

-- 外部キーの子の列の索引。note_id は主キーの先頭の列が兼ねる
CREATE INDEX note_tag_tag_id ON note_tag (tag_id);
