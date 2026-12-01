-- 実績と写した実績に、リポジトリの URL の列 repository_url を足す。書き方の決まりは 0003 の冒頭にある。
--
-- その実績のコードを置いたリポジトリの URL（specs/001-career-and-project/spec.md の FR-018、
-- specs/002-resume/spec.md の写した実績。issue #411）。ホストを問わない（GitHub・GitLab・Gist）。
-- 値の形は関連 URL（url）と同じく、アプリケーションが Web の URL かを確かめ、列の CHECK は置かない。
-- NULL はリポジトリが無いこと。秘匿化した実績では訪問者に出さない（関連 URL と同じ。FR-026）。
-- 既定値が NULL の列は ALTER TABLE ADD COLUMN で足せるため、表を作り直さない
-- （https://www.sqlite.org/lang_altertable.html#altertabaddcol）
ALTER TABLE project ADD COLUMN repository_url TEXT;

ALTER TABLE resume_project ADD COLUMN repository_url TEXT;
