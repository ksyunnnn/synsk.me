---
status: accepted
date: 2026-12-21
decision-makers: synsk
consulted: Claude Code
---

# note に付ける札を「タグ」と呼ぶ

## Context and Problem Statement

[#457](https://github.com/ksyunnnn/synsk.me/issues/457#issuecomment-7806338016) は「検討」で、note に付ける札を「書き手が記事に付ける、何についての記事かを示す札。1つの記事に何個でも付けられる」と定めた。この札を、画面とコードで何と呼ぶかを決める。

似たものを指す語がいくつかある。2026-12-21 に、辞書と一次の記録で元の意味を確かめた。

- タグ（tag）: 元は、物に付けてそれが何かを示す札。情報の分野では、情報を分類・整理するために付ける語（[Merriam-Webster](https://www.merriam-webster.com/dictionary/tag)、[Dictionary.com](https://www.dictionary.com/browse/tag)、[Wikipedia: Tag (metadata)](https://en.wikipedia.org/wiki/Tag_(metadata))）
- ハッシュタグ: 2007-08-23 に Chris Messina が Twitter で、IRC のチャンネル名にならって `#` で話題をまとめる使い方として提案した。元の意味は話題ごとにまとめることで、他人の投稿とつながるのはその結果である（[Carnegie Mellon University: The Origin Story](https://www.cmu.edu/homepage/computing/2014/summer/originstory.shtml)、[NPR](https://www.npr.org/sections/thetwo-way/2017/08/23/545604420/-happy-birthday-twitters-signature-feature-turns-ten)）
- キーワード（keyword）: 題や文書から取り出した重要な語で、主に中身の索引に使う。文章の中から取り出す点で、外から付けるタグと違う（[Merriam-Webster](https://www.merriam-webster.com/dictionary/keyword)、[Dictionary.com](https://www.dictionary.com/browse/keyword)）
- テーマ（theme）: 作品の主題。中心となる 1 つの考えで、記事ごとに何個も付けるものではない（[Merriam-Webster](https://www.merriam-webster.com/dictionary/theme)、[Dictionary.com](https://dictionary.com/browse/theme)）

## Considered Options

* タグ
* ハッシュタグ
* キーワード
* テーマ

## Decision Outcome

Chosen option: "タグ", because #457 の定義（外から付ける・1 つの note に何個でも付けられる・何についての note かを示す）が、タグの元の意味と一致するため。ハッシュタグは他人の投稿をまたいだまとまりを、キーワードは本文から取り出した語を、テーマは中心となる 1 つの主題を指す。

画面では「タグ」、コードと DB では `tag` と呼ぶ。

### Consequences

* Good, because 語の元の意味と、書き手が外から何個でも付ける使い方が一致する
* Bad, because 「タグ」は HTML の要素の書き方（`<p>` など）も指す。コードの中では、DB の表 `tag` と note の文脈で区別する

### Confirmation

DB の表が `tag` と `note_tag`（`migrations/0035_create_tag.sql`）で、管理画面の note のフォームの欄の名前が「タグ」（`src/features/note/components/note-form.tsx`）であることを、レビューで確かめる。語の選び方を自動で確かめる手段は思いつかなかった。

## More Information

- [#484](https://github.com/ksyunnnn/synsk.me/issues/484): note にタグを付ける
- [#457](https://github.com/ksyunnnn/synsk.me/issues/457#issuecomment-7806338016): タグの定義
