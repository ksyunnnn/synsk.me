---
status: accepted
date: 2026-12-22
decision-makers: synsk
consulted: Claude
---

# 公開ページのデザインの決まりと値を、リポジトリの直下の DESIGN.md だけに置く

## Context and Problem Statement

2026-12-22 の時点で、デザインの決まりと値は 3 か所にあった。

- `design/guidelines.md`：デザインの 5 つの層の決まり（ADR-0037・ADR-0038）。サイト全体（管理画面を含む）が対象で、多くは HIG の項目の対応表
- `design/foundations.pen`：Foundations の決まりと値（ADR-0039）。値は shadcn/ui に近い無彩色の系統（ADR-0005）
- `design/DESIGN.md`：公開ページの見た目の決まりと値。[@google/design.md](https://github.com/google-labs-code/design.md)（0.5.0）の書式で書き、`npm run design:tokens` で `src/app/design-tokens.css` に書き出す

公開ページ（トップ・note・問い合わせ・プライバシー・About・404）は DESIGN.md の値で作り直していた。管理画面は、色・画面の幅・文字を自分の名前空間（`src/app/dash/colors.css`・`src/app/dash/theme.css`）に持ち、DESIGN.md を使っていなかった（#410）。foundations.pen の値を使うのは、承認していない公開ページ（forbidden・実績と life event の詳細）と lab の古いトークン（`src/app/globals.css`）だけになっていた。

正本が 3 か所あると、どれに従えばよいかを読み手が決められない。

## Decision Drivers

* 公開ページは DESIGN.md をもとにできている（オーナーが 2026-12-22 に決めた must）
* DESIGN.md は管理画面や foundations に依存しない（同じ）
* 管理画面は DESIGN.md の影響を受けない

## Considered Options

* DESIGN.md を公開ページの正本にし、guidelines.md と foundations.pen を消す
* guidelines.md を残し、DESIGN.md と並べて置く
* foundations.pen を凍結した写しとして残す（2026-12-01 に #410 で決めていた案）

## Decision Outcome

Chosen option: "DESIGN.md を公開ページの正本にし、guidelines.md と foundations.pen を消す", because 正本が 1 つになり、管理画面との境目が名前空間で切れているため。

- 公開ページのデザインの決まりと値は、`DESIGN.md` だけが持つ。DESIGN.md は管理画面に触れない
- 公開ページの基本の値（色・文字の段・余白・角）は、DESIGN.md の書き出しから取る。書き出せない値（画面の幅・動き・`clamp()`）は DESIGN.md に値を書き、コードの写しに DESIGN.md を指すコメントを付ける。動きの値もこの形にし、2026-12-01 に #410 で決めた「DESIGN.md は動きを文章だけで持つ」（`@google/design.md` 0.4.0 が動きのトークンを持たなかったため）を置き換える
- 管理画面は、自分の名前空間の値を使い、DESIGN.md を使わない。決まりは HIG に直接従う
- guidelines.md のうち、公開ページにも当てはまる Feedback・Loading・Focus・Keyboards の決まりは、DESIGN.md の Components に写した。原則は DESIGN.md の Overview、アカウントは ADR-0013、headless のライブラリは ADR-0032 が持つ
- `DESIGN.md` は、リポジトリの直下に置く（[@google/design.md の README](https://github.com/google-labs-code/design.md) の例と同じ置き場）。`design/` は消す。中にあった `guidelines.md`・`foundations.pen`・`foundations_archived.pen` と、使われていなかった探索の `.pen`・Simple Icons の写し（ADR-0004 のときに `.pen` 用に保存したもの）・シェーダーも消す

この記録は ADR-0005・ADR-0037・ADR-0038・ADR-0039 を置き換える。

### Consequences

* Good, because 公開ページの見た目を直すときに見る文書が 1 つになる
* Good, because DESIGN.md を変えても、管理画面の見た目は変わらない
* Bad, because 承認していない公開ページ（forbidden・実績と life event の詳細）と lab は、DESIGN.md に載せ替えるまで、出典の無い古いトークン（`src/app/globals.css`）を使い続ける
* Bad, because 管理画面には、HIG のほかに決まりを書いた文書が無い
