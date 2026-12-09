---
status: accepted
date: 2026-12-09
decision-makers: synsk
consulted: Claude Code
---

# 1 件の実績に、オーナーがした行為を複数、入力した順で持たせる

## Context and Problem Statement

ADR-0055 は、実績の種類をオーナーがその実績で何をしたか（開発・主催・登壇・その他）の 1 軸で分け、1 件の実績に 1 つの値を持たせた。1 件の実績が 2 つの行為にまたがるときの決まりは置かず、「またがる実績を登録するときに決める」とした。

meatup（https://2018.meatup.love/ 、https://2019-summer.meatup.love/ 、https://2026.meatup.love/ ）は、オーナーがイベントを主催し、そのためにサイトを企画・開発した 1 つの出来事で、主催と開発を分けられない。値が 1 つだと、主催と開発のどちらかが種類のラベルと絞り込みから落ちる。

## Decision Drivers

* 1 つの出来事を 1 件の実績として登録する
* 種類のラベルと絞り込みに、オーナーがした行為が漏れずに出る

## Considered Options

* 1 件の実績に、行為を複数、入力した順で持たせる
* 行為は 1 つのまま、またがったときは目的にあたる行為を付ける
* 主催の行と開発の行に分けて関連づける

## Decision Outcome

Chosen option: "1 件の実績に、行為を複数、入力した順で持たせる", because 1 つの出来事を 1 件のまま登録でき、どの行為もラベルと絞り込みに出るため。オーナーが 2026-12-09 に決めた（[issue #416 の決定](https://github.com/ksyunnnn/synsk.me/issues/416#issuecomment-7548699435)）。

- 行為の値と表示名は ADR-0055 と同じ `develop`（開発）・`host`（主催）・`talk`（登壇）・`other`（その他）
- 1 件の実績は行為を 1 つ以上持つ。同じ行為を 2 つ持たない
- 行為はオーナーが入力した順で持つ。どの行為を主にするかは決めない。順を持つのは、主な行為を決めるときに、行を移さずに使えるようにするため
- 組み合わせは制限しない。「その他」もほかの行為と一緒に持てる
- 行為は表 `project_kind`（`project_id`・`kind`・`position`）が持ち、`project.kind` は持たない
- 職務経歴書に写した実績の種類（`resume_project.kind`）は 1 つのまま。写すときは入力した順で最初の行為を写す。複数の行為を写すかは [issue #432](https://github.com/ksyunnnn/synsk.me/issues/432) が持つ

### Consequences

* Good, because 1 つの出来事が 1 件のまま、主催と開発の両方をラベルと絞り込みに出せる
* Bad, because 行為を読む箇所が、表を 1 つ結ぶか、実績ごとに並びを読む形になる
* Bad, because 訪問者の画面・一覧・職務経歴書が複数の行為をどう出すかを決めていない。それまでは入力した順で最初の行為を出す（[issue #432](https://github.com/ksyunnnn/synsk.me/issues/432)）

### Confirmation

- `project_kind` の CHECK が 4 値だけを許し、主キー（`project_id`・`kind`）と UNIQUE（`project_id`・`position`）が、同じ行為と同じ順の重なりを拒む（`migrations/0032_add_project_kind_table.sql`）
- 行為が 1 つ以上あることは、保存の前に `parseProjectContent`（`src/features/project/domain/project.ts`）が確かめる。DB の制約では確かめない
- `tests/workers/project-repository.test.ts` が、複数の行為を入力した順で保存し、編集で入れ直し、どれかの行為で絞れることを確かめる

## Pros and Cons of the Options

### 1 件の実績に、行為を複数、入力した順で持たせる — 採用

* Good, because 1 つの出来事を 1 件のまま登録できる
* Good, because 行為の値と軸は ADR-0055 のまま変えずに済む
* Bad, because 表が 1 つ増え、入力・表示・検査が増える

### 行為は 1 つのまま、またがったときは目的にあたる行為を付ける

* Good, because 表を変えずに済む
* Bad, because 目的でない行為（meatup の開発）が、ラベルにも絞り込みにも出ない

### 主催の行と開発の行に分けて関連づける

* Good, because 1 件の実績の行為が 1 つのままで済む
* Bad, because 1 つの出来事を 2 件に割り、一覧に同じ出来事が 2 回出る

## More Information

- ADR-0055 を置き換える
- 実装は [PR #435](https://github.com/ksyunnnn/synsk.me/pull/435)
