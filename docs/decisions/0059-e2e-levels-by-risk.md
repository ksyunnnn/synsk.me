---
status: accepted
date: 2026-12-09
decision-makers: synsk
consulted: Claude Code
---

# E2E を壊れたときの影響でレベル 1〜3 に分け、レベル 3 は main へのマージ後に回す

## Context and Problem Statement

[ADR-0019](./0019-testing-strategy.md) は PR の CI を Tolerable 10 分・Goal 5 分とした。2026-12-09 の PR の CI は 7〜8 分で、E2E が 220〜265 秒を占める（[#424](https://github.com/ksyunnnn/synsk.me/issues/424)）。結合と重なる E2E を消し、結合をファイル単位の並列にしたが、E2E は縮んでいない。

E2E の多くは管理画面の細部（同時編集・書きかけ・選び直し・JavaScript が動く前の入力・狭い画面の表示）を確かめる。管理画面を使うのはオーナーだけである。2026-11-10〜2026-12-09 に失敗した CI 60 回のうち E2E が落ちたのは 20 回で、落ちたテストは 7 本だった。管理画面の細部を確かめる `dash-reselect`・`note-draft`・`unsaved-input`・`note-concurrency` は一度も落ちていない（再試行で通った失敗と、E2E より前で止まった回は数えていない）。

E2E のうち、どれを PR の CI で回すか。

## Decision Drivers

* 守る over 手軽さ（[SOFTWARE_DESIGN.md](../SOFTWARE_DESIGN.md#1-守る-over-手軽さ)）
* 止まる over 危ない方へ進む（[SOFTWARE_DESIGN.md](../SOFTWARE_DESIGN.md#2-止まる-over-危ない方へ進む)）
* 少なく正しく over 多く不確か（[SOFTWARE_DESIGN.md](../SOFTWARE_DESIGN.md#3-少なく正しく-over-多く不確か)）
* PR の CI を Goal 5 分に収める（ADR-0019）

## Considered Options

* 影響でレベルに分け、レベル 3 を main へのマージ後に回す
* 影響の小さい E2E を消す
* E2E をジョブに分けて並列に回す

## Decision Outcome

Chosen option: "影響でレベルに分け、レベル 3 を main へのマージ後に回す", because 検査を残したまま PR の CI から外せ、外す基準を設計原則の順位で決められる。

リスクのレベルは、影響と起こりやすさで決まる（ISTQB Glossary の [risk level](https://glossary.istqb.org/en_US/term/risk-level)）。影響は、テストの確かめ（assertion）が守るものを設計原則の順位に当てて決める。

レベルは、テストの確かめ（`expect`）が何を確かめるかで決める。判定を A から順に当て、最初に当てはまった判定のレベルにする。テストが呼ぶ `tests/e2e/support/` の関数の中の確かめも含める。

| 判定 | テストが確かめること | レベル | 守る設計原則 |
|---|---|---|---|
| A | `/dash` の外の URL（訪問者の経路）の画面か応答で、値が無いこと・404 になること | 1 | 1 守る |
| B | `actAsAuthor` を使わない文脈か、オーナーでなくなった文脈で `/dash` を開き、拒まれること | 1 | 1 守る |
| C | `/dash` の外の URL の画面か応答で、中身が出ること | 1 | 1 守る（訪問者に見せるものが出る） |
| D | 保存か公開の操作の後に、保存・公開されないこと（誤りの表示、入力が残る、保存を止めた知らせ） | 2 | 2 止まる |
| E | 保存の送信の HTTP の要求（ヘッダ・本文の大きさ） | 2 | 2 止まる（壊れるとすべての保存が止まる） |
| F | A〜E のどれでもない | 3 | — |

レベル 1・2 は PR の CI で、レベル 3 は main へのマージ後に回す。

* すべての E2E のテストは、レベルの Playwright の札（`@level1`・`@level2`・`@level3`）を持つ。札の無いテストは ESLint（`eslint.config.mjs` の `synsk/e2e-level-tag`）が止める
* PR の CI（`.github/workflows/ci.yml`）は `--grep-invert @level3` で回す
* `.github/workflows/e2e-level3.yml` が `--grep @level3` を、main への push と、`tests/e2e/`・`tests/support/`・`playwright.config.ts` を変えた PR で回す。main の回は取り消さない

### Consequences

* Good, because PR の CI の E2E から、レベル 3 の分が外れる
* Good, because 検査は残る。設計原則 3 の「満たすべきことを検査で確かめる」を崩さない
* Bad, because レベル 3 で見つかる壊れは、main に入り本番へ出た後に分かる。影響は管理画面の細部に限る
* Bad, because テストを足すたびに、レベルを決める手間が増える

### Confirmation

* `npx playwright test --list --grep @level3` が、レベル 3 のテストを並べる
* 互いの結果を見ない 2 つのエージェントがこの判定を 125 本に当て、125 本ともレベルと判定が一致した（2026-12-09）
* PR の CI の E2E のステップが、レベル 3 のテストを回さない

## Pros and Cons of the Options

### 影響の小さい E2E を消す

* Good, because CI の時間も、テストを保つ手間も減る
* Bad, because 設計原則 3 の「満たすべきことを検査で確かめる」を崩す。spec の要件（たとえば note の書きかけ）を確かめるテストがなくなる

### E2E をジョブに分けて並列に回す

* Good, because どのテストも PR の CI で回り続ける
* Bad, because ジョブごとに npm ci・ビルド・ブラウザの導入を繰り返す（1 ジョブあたり約 1.5〜2 分）
* Bad, because 管理画面の細部のテストが PR を待たせる形は変わらない
