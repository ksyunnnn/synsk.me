---
status: accepted
date: 2027-01-02
decision-makers: synsk
consulted: Claude
---

# 何をしているかは名前と型で伝え、コメントには理由だけを書く

## Context and Problem Statement

オーナーは、コードにコメントが多く、人が読めない状態になっていると感じている（2027-01-02）。同じ日に `src/` の TypeScript 483 ファイルを数えた。

- コメントだけの行は 5,930 行で、コードの行と合わせた 15.5% を占める
- 5 行以上続くコメントを持つファイルは 219 ある
- コメントだけの行が 3 割以上を占めるファイルは 80 ある

`src/shared/routes.ts` の先頭のコメントは「画面の経路」と書いていたが、画像・RSS・JSON を返す経路も持っていた。型検査・静的解析・テストのどれも、このずれを検出しなかった。

`src/shared/routes.ts` で、説明のコメントが要らなくなるように名前と引数の形を直すことを試した。コメントの行は 46 から 9 になり、期待する経路を変えずに単体テストが通った。オーナーは、直した後のコードを読んで採用した。

コメントに何を書くかについて、次の記述を原文で確かめた（2027-01-02）。

- Evans の DDD Reference（2015-03）の Intention-Revealing Interfaces: `Name classes and operations to describe their effect and purpose, without reference to the means by which they do what they promise.`
- Google の Engineering Practices: `Usually comments are useful when they explain why some code exists, and should not be explaining what some code is doing.`、`If the code isn't clear enough to explain itself, then the code should be made simpler.`
- Robert C. Martin の Necessary Comments（2017-02-23）: `I have advised programmers to consider comments as a last resort.`
- GitLab の Code comments: `Limit a comment to three lines of prose.`

Software Engineering at Google の 10 章は、公開の関数とクラスに必ずコメントを付けるとし、上の記述より多くのコメントを求める。

## Decision Drivers

* 単純さ over 先回りの構造（[SOFTWARE_DESIGN.md](../SOFTWARE_DESIGN.md#9-単純さ-over-先回りの構造)）。読むことと変えることの手間を増やさない

## Considered Options

* 名前・型・関数の分け方を先に直し、コメントには理由と制約だけを書く
* コメントの行数に上限を設ける
* 公開の関数とクラスに、必ず説明のコメントを付ける

## Decision Outcome

Chosen option: "名前・型・関数の分け方を先に直し、コメントには理由と制約だけを書く", because コードとコメントのずれは検査で見つからず、説明をコードそのものに持たせればずれが起きないため。

- 説明のコメントは、消す対象ではなく、コードを直す場所の目印として扱う。コードを直さずに、コメントだけを消さない
- 比べた案や計測の結果などの経緯は、コメントに書かず、`docs/decisions/` か Issue に置く
- 既にあるコメントを、一括で減らさない

### Consequences

* Good, because 呼ぶ側のコードだけで、引数の意味が読める
* Good, because コードと食い違う説明が残りにくい
* Bad, because 名前の変更が、呼ぶ側のファイルにも及ぶ
* Bad, because 既にあるコードには、説明のコメントが残る

### Confirmation

判定手段がない。コメントが「何を」を説明しているか「なぜ」を説明しているかは、静的解析では見分けられない。

## Pros and Cons of the Options

### 名前・型・関数の分け方を先に直し、コメントには理由と制約だけを書く

* Good, because 説明とコードが同じものになる
* Bad, because コメントを書くより手間がかかる

### コメントの行数に上限を設ける

* Good, because 静的解析で検査できる
* Bad, because コードを直さずにコメントだけを削っても通り、読む手がかりが減る

### 公開の関数とクラスに、必ず説明のコメントを付ける

* Good, because 実装を読まずに使い方が分かる
* Bad, because 名前から読めることも書くことになり、コメントが増える

## More Information

- [Eric Evans: DDD Reference](https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf)
- [Google Engineering Practices: What to look for in a code review](https://google.github.io/eng-practices/review/reviewer/looking-for.html)
- [Robert C. Martin: Necessary Comments](https://blog.cleancoder.com/uncle-bob/2017/02/23/NecessaryComments.html)
- [GitLab: Code comments](https://docs.gitlab.com/development/code_comments/)
- [Software Engineering at Google: Documentation](https://abseil.io/resources/swe-book/html/ch10.html)

関連する決定の記録

- [ADR-0032: デザインパターンの基本を 9 つ置き、中身が合うものだけ一般名で呼ぶ](./0032-basic-design-patterns.md)
- [ADR-0033: コード規約を静的解析の設定そのものにする](./0033-code-conventions-as-static-analysis.md)
