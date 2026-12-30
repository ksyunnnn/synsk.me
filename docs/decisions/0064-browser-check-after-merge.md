---
status: accepted
date: 2026-12-30
decision-makers: synsk
consulted: Claude Code
---

# 複数ブラウザの検査を main へのマージごとに回し、結果を毎回 PR にコメントする

## Context and Problem Statement

[ADR-0063](./0063-browser-support-grades.md) は、ブラウザの等級ごとに保証することを決めた。それを満たすかを、いつ、何で確かめるかは、標準をリリースの前に、最低限を不具合の報告を受けたときに確かめるとしていた。

- main へのマージがそのままリリースになり、1 日に何度もある。標準の Safari を毎回手で開くのは続かない
- 最低限を報告があるまで確かめないとする扱いには、出典がない。Yahoo! の [Graded Browser Support](https://github.com/yui/yui3/wiki/Graded-Browser-Support) は C を代表の 1〜2 種類で試すとし、MDN の[テスト戦略](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Testing/Testing_strategies)は古いブラウザの等級を試すとする
- [ADR-0019](./0019-testing-strategy.md) は複数ブラウザの検査を定期の段階に置くが、この決定の前には作られていなかった。PR の CI は約 6 分で、Goal の 5 分を超える
- WebKit 26.0 と 26.4 で出た表示の崩れは、26.5 と 26.6 では出なかった（[#548](https://github.com/ksyunnnn/synsk.me/issues/548)）。最新の版だけを試しても見つからない崩れがある
- Playwright の WebKit は開発中の最新版から作られ、本物の Safari では動かせない（[公式の説明](https://playwright.dev/docs/browsers#webkit)）

等級ごとの保証を、いつ、何で確かめるか。

## Decision Drivers

* 少なく正しく over 多く不確か（[SOFTWARE_DESIGN.md](../SOFTWARE_DESIGN.md#3-少なく正しく-over-多く不確か)）
* PR を待たせない
* 検査が回っているかどうかが、見て分かる

## Considered Options

* main へのマージごと
* PR ごと
* 本番に対して定期
* 不具合の報告を受けたとき

## Decision Outcome

Chosen option: "main へのマージごと", because PR を待たせずに、崩れに気づくまでの時間を検査が終わるまでに縮められる。

* 公開ページを視認して操作できるかを、自動で確かめる。視認は、文字と画像が左右で切れていないことと、ぼかしの膜の切り抜きが無効になっていないことで見る
* 対象は Safari の標準の各メジャー版と、最低限の下限に近い版にする。Firefox と、Chrome・Edge の下限の版は含めない。崩れが起きたことがあるのは Safari だけのため
* 古い版は、Playwright の古い版が配るブラウザを使う
* 検査、結果のコメント、issue の作成は、GitHub Actions が自動で行う。崩れを直すのは、オーナーか、オーナーが頼んだ Claude とする
* 結果は、通った回も含めて毎回、マージした PR にコメントする。検査を終えられなかった回も、そのことを書く。コメントが無ければ、回っていないと分かる
* 崩れが見つかった回と、検査を終えられなかった回は、issue を作る。開いた issue があれば、コメントを足す
* 配置は、公開ページの見た目を変えた PR で、作った人か Claude が、マージの前に iOS のシミュレータの Safari で見る

ADR-0019 が定期の段階に置いた複数ブラウザの検査は、この検査が担う。

### Consequences

* Good, because PR の CI の時間が延びない
* Good, because 検査が止まったことに、コメントが無いことで気づける
* Bad, because 崩れは、本番に出た後に見つかる
* Bad, because Firefox と、Chrome・Edge の下限の版での崩れと、切り抜きの無効以外の原因によるぼけは見つからない
* Bad, because 管理画面から公開した内容による崩れは、次のマージまで見つからない
* Bad, because Playwright の古い版を使い続けられる保証がない。古い版の WebKit で試す方法は、公式の資料に推奨の記載を見つけていない

### Confirmation

* [#550](https://github.com/ksyunnnn/synsk.me/pull/550) の直す前の CSS で回すと、WebKit 17.4・18.0・26.0 で落ち、27.2 で通った（2026-12-30）
* マージした PR に、結果のコメントがあることを見る

## Pros and Cons of the Options

### main へのマージごと — 採用

* Good, because [ADR-0059](./0059-e2e-levels-by-risk.md) のレベル 3 の E2E と同じ仕組みを使える
* Bad, because 本番に出る前には止められない

### PR ごと

* Good, because 本番に出る前に止められる
* Bad, because PR を待たせる

### 本番に対して定期

* Good, because 管理画面から公開した内容による崩れも見つかる
* Bad, because どの変更が原因かを、後から調べる必要がある

### 不具合の報告を受けたとき

* Good, because 手間がかからない
* Bad, because 報告があるまで、読めない人がいることに気づかない
