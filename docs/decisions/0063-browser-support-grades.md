---
status: accepted
date: 2026-12-30
decision-makers: synsk
consulted: Claude Code
---

# 対応するブラウザを等級に分け、等級ごとに保証することを変える

## Context and Problem Statement

対応するブラウザと版を定めた記述がない。不具合を直すか、演出が欠けるのを許すかを、決まりに照らして判断できない。

2026-12-27 に、本番のトップの内容が iOS の Safari で読めないと分かった。画面の周りだけをぼかす演出が中央までぼかし、カードが画面の右端で切れた。同じ見た目を iOS 18.6 と 26.3 のシミュレータの Safari で確かめた。WebKit 26.0 と 26.4 では、ぼけを切り抜く `mask-image` が無効になり、カードを縮める倍率が 1 になっていた（[#548](https://github.com/ksyunnnn/synsk.me/issues/548)、[#550](https://github.com/ksyunnnn/synsk.me/pull/550)）。報告の端末は iOS 26.6.1 で、この版で同じ原因かは確かめていない。

オーナーは、一部のアニメーションが動かないことは許せるが、内容が見られないことは許せないとした。

公開されている決め方は、ブラウザごとに保証の水準を変える点で共通する。

- [Wikimedia](https://www.mediawiki.org/wiki/Compatibility#Browsers) は A・C・X の 3 等級を持つ。名前は Yahoo! の [Graded Browser Support](https://github.com/yui/yui3/wiki/Graded-Browser-Support) と同じである。A は常にテストし、C は内容が読めて操作ができることを保証し、X はほぼテストせず、締め出しもしない
- [GOV.UK](https://www.gov.uk/service-manual/technology/designing-for-different-browsers-and-devices) は、見た目の小さな差を許し、必要な情報と機能をどのブラウザでも使えることを求める
- [Progressive enhancement](https://developer.mozilla.org/en-US/docs/Glossary/Progressive_Enhancement) は、欠かせない内容と機能を土台にし、新しいブラウザに良い体験を足す

版の範囲の書き方は、公開されている例で 4 つに分かれる。

| 書き方 | 例 |
|---|---|
| 固定の版 | [Next.js](https://nextjs.org/docs/architecture/supported-browsers) は Chrome 111 以上、Safari 16.4 以上など |
| 最新から数える | [Google Workspace](https://support.google.com/a/answer/33864) は Firefox・Safari・Edge の最新と 1 つ前 |
| 公開からの期間 | [Angular](https://angular.dev/reference/versions) は、基準日から 30 か月以内に公開された版。主要なブラウザが揃って対応してから 30 か月たった機能を指す [Baseline](https://web.dev/baseline) の Widely available に基づく |
| 利用の割合 | [Browserslist](https://github.com/browserslist/browserslist) の既定は、0.5% を超える版、または最新 2 版など |

StatCounter の[日本の iOS の版の割合](https://gs.statcounter.com/ios-version-market-share/mobile-tablet/japan)（2026-12、12-30 に取得）では、最新 3 メジャー版（27・26・18）の合計が 94.2%、公開から 2 年 6 か月以内の版（17.6 以降）の合計が 95.0% である。synsk.me の訪問者の割合ではない。

どのブラウザで、何を保証し、それをどこに書くか。

## Decision Drivers

* [たどり着きたい情報](../PRINCIPLES.md#5-たどり着きたい情報)
* 部分的に成り立つ over 全部か無か（[SOFTWARE_DESIGN.md](../SOFTWARE_DESIGN.md#4-部分的に成り立つ-over-全部か無か)）
* 新しい CSS を使った演出を、諦めずに試せる
* 時間がたっても、書き換えずに通用する

## Considered Options

### 保証の決め方

* 等級に分け、等級ごとに保証することを変える
* 対応する版を 1 本の線で決め、その中では同じ見た目を保証する
* Baseline の Widely available の機能だけを使う

### 内容と操作を保証する版の下限

* 公開から 2 年 6 か月以内の版
* 固定の版（Safari 16.4・Chrome 111・Firefox 128 以降）
* 利用の割合

### 結論の置き場所

* `docs/BROWSER_SUPPORT.md` を新設する
* `REQUIREMENTS.md` に書く
* この記録に書く

## Decision Outcome

**ブラウザを「標準」「最低限」「対象外」の 3 等級に分ける。内容と操作は標準と最低限で、配置は標準だけで保証し、演出はどの等級でも欠けてよいとする。** 内容を読めることを広い範囲で守りながら、演出には新しい CSS を使えるためである。

**標準は最新から数え、最低限は公開から 2 年 6 か月で区切る。** 固定の版は、時間がたつと下限の意味を失うためである。2 年 6 か月は Baseline の 30 か月に揃える。

**等級の判断には、この決まりから出した版の一覧を使い、Safari の新しいメジャー版が公開されたときに計算し直す。** 判断のたびに公開日を調べる手間をなくすためである。

**等級と保証することの一覧は、新設する `docs/BROWSER_SUPPORT.md` に置く。** 守り続けるルールを決定の記録に置かない扱いは、[ADR-0025](./0025-crawling-document.md) と同じである。`REQUIREMENTS.md` は、その保証を満たすことを要件として 1 件持つ。

等級の名前に A・C・X を使わないのは、名前だけでは意味が伝わらないためである。

### Consequences

* Good, because 不具合が起きたとき、等級と保証することから、直すべきかを決められる
* Good, because 演出は、欠けたときの見え方を用意すれば、対応の狭い CSS も使える
* Good, because 版の一覧を見るだけで等級が分かり、計算し直すときの値も公開日から決まる
* Bad, because 演出を足すたびに、働かないときの見え方を作り、確かめる手間が増える
* Bad, because 最低限の等級の崩れは、報告があるまで分からない
* Bad, because 計算し直すまでの間、最低限の下限は 2 年 6 か月より古い版を含む。計算し直すのを忘れると、固定の版と同じになる
* Bad, because 入れ物が 1 つ増える

### Confirmation

自動テストは Chromium だけで回り、Safari での崩れを検出できない。[ADR-0019](./0019-testing-strategy.md) が定期の段階に置く複数ブラウザの検査は、2026-12-30 の時点で作られていない。それまでは次を手で行う。

* 訪問者が到達する経路を、標準の Safari の最も古い版と最新の版で開き、保証することを満たすかを見る
* 演出の CSS を無効にして同じ経路を開き、内容を読めて操作できることを見る

最低限の下限の版（2026-12-30 の時点で iOS 17.6）では、一度も確かめていない。

## Pros and Cons of the Options

### 保証の決め方

#### 等級に分け、等級ごとに保証することを変える — 採用

* Good, because 確かめる手間を、利用の多い版に寄せられる
* Bad, because 等級と保証することの 2 つの軸を覚える必要がある

#### 対応する版を 1 本の線で決め、その中では同じ見た目を保証する

* Good, because 決まりが短い
* Bad, because 線を古い版に引くと使える演出が減り、新しい版に引くと内容を読めない人が増える

#### Baseline の Widely available の機能だけを使う

* Good, because 使ってよい機能を、機械で判定できる
* Bad, because 対応済みとされる機能でも、版による計算の誤りは防げない
* Bad, because 新しい CSS を演出に使えない

### 内容と操作を保証する版の下限

#### 公開から 2 年 6 か月以内の版 — 採用

* Good, because 計算し直すときの値が、公開日から決まる
* Bad, because 古い版のまま使い続ける人の割合を反映しない

#### 固定の版（Safari 16.4・Chrome 111・Firefox 128 以降）

スタイルに使う Tailwind CSS v4 の[前提](https://tailwindcss.com/docs/compatibility)に合わせた値である。

* Good, because 対象の版を、計算せずに読める
* Bad, because 時間がたつほど古い版を抱え、書き換えが要る

#### 利用の割合

* Good, because 訪問者の実態に合う
* Bad, because 統計を見ないと対象の版が分からず、統計の取り方で変わる

### 結論の置き場所

#### `docs/BROWSER_SUPPORT.md` を新設する — 採用

* Good, because 結論だけを 1 つの文書で読め、改めるときも書き換えられる
* Bad, because `docs/README.md` の表と参照の向きを更新する必要がある

#### `REQUIREMENTS.md` に書く

* Good, because 入れ物を増やさない
* Bad, because 書式が見出しと根拠の 2 行に限られ、等級と保証の表を書けない

#### この記録に書く

* Good, because 理由と結論を 1 つの文書で読める
* Bad, because 承認後に書き換えないため、範囲を改めるたびに記録を置き換えることになる
