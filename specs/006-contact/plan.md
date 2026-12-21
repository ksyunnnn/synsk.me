# Implementation Plan: 問い合わせ導線

**Branch**: `feature/467-contact` | **Date**: 2026-12-19 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/006-contact/spec.md`

## Contents

- Summary
- Technical Context
- Constitution Check
- 要件と検査の対応
- 公開の前の作業
- Project Structure

## Summary

訪問者は、公開ページの入口か `/contact` から、相談か感想をログインなしで送る。Server Action が値と上限を確かめ、対象のページの題名を訪問者向けの読み口から引き、Cloudflare Email Service でオーナーへ 1 通送る。送信の記録は、書かれた値を除いて D1 に残す。操作は決まった名前のブラウザのイベントで知らせ、計測のツールを後からつなげる。

この plan は、データと動きが画面に届くところまでを作る。画面の構成・言葉・見た目は画面設計で決める。`/contact`・`/privacy`・各ページの入口に出ている文字は、つながりを確かめるための開発用の名前である。動きは `src/features/contact/components/use-contact-form.ts` が持ち、画面を作るときは `contact-form.tsx` と `src/app/privacy/page.tsx` を置き換える。

## Technical Context

**Language/Version**: TypeScript 6.0、Node.js 22 以上

**Primary Dependencies**: vinext 1.2（Next.js 16.4.2 の App Router・Server Actions）、React 19.3。新しい package を足さない

**Storage**: Cloudflare D1 の表 `contact_delivery`（[data-model.md](./data-model.md)）

**Testing**: Vitest（単体・workerd・結合）、Playwright（E2E）。ADR-0019 の 4 段階

**Target Platform**: Cloudflare Workers（Workers Free）

**Performance Goals**: `/contact` と `/privacy` は `docs/REQUIREMENTS.md` の NFR-03〜NFR-07 を満たす

**Constraints**: 送れる宛先は、Email Service で確認済みのアドレスだけ（[research.md](./research.md) の R1）

**Scale/Scope**: 受け手はオーナー 1 人。上限は次のとおり

| 対象 | 上限 |
|---|---|
| 送り手ごとの送信。直す所を示すときと連絡先を確かめるときは数えない | 60 秒に 5 回 |
| 送り手ごとの、止めた送信の記録 | 60 秒に 5 件 |
| 全体の送信 | 24 時間に 50 通 |
| 送信の仕組みの失敗。送った数とは別に数える | 24 時間に 50 件 |
| 止めた送信の記録 | 理由ごとに 24 時間に 25 件 |

## Constitution Check

| 原則・制約 | 判定 | 根拠 |
|---|---|---|
| I. Protected Values | 通る | 題名は訪問者向けの DTO から引き、秘匿化した実績は秘匿化した題になる。宛先は secret だけが持つ。書き込む表は訪問者が増やす記録だけで、オーナーのデータを書き換えない |
| II. Stop on Missing Input | 通る | 送り手が分からない・上限を数えられない・記録を作れない・宛先が無いときは送らない。上限は Scale/Scope の値 |
| III. Verified Scope | 通る | 下の表 |
| IV. Partial Availability | 通る | 題名を引けなくても、対象のページを添えずに届ける。送れなければ DM を案内する |
| V. Accessible Controls | 通る | ネイティブの要素だけで作り、JavaScript なしでも送れる。結果へフォーカスを移す |
| VI. Measure Before Optimizing | 通る | 速さのための仕組みを含めない |
| VII. Boundary Translation | 通る | Email Service の応答とエラーは `send-mail.ts` の中で `DeliveryOutcome` に変える |
| VIII. Portable Core | 通る | Email の binding は `src/features/contact/server/send-mail.ts`、Rate Limiting は `src/shared/server/rate-limit.ts`、D1 は `d1-delivery-repository.ts` だけで使う |
| IX. Simplicity | 通る | `shared/` に足すのは `rate-limit.ts` だけで、使い手は note の拍手と問い合わせの 2 つ |
| Test Layering | 通る | 値だけの計算と送らない条件は単体、上限の数え方は workerd、応答は結合、ハイドレーションの後の操作は E2E |
| Display Speed | 通る | 判定はフィールドの計測 |
| Cacheability | 通る | `/contact` は来たページで中身が変わるためキャッシュしない。`/about` と `/privacy` は `'use cache'` |
| Allowlist Visibility | 通る | 対象のページが持つのは種類・題名・経路だけ。記録が持つのは FR-031 の項目だけ |

## 要件と検査の対応

段階: 単＝単体、W＝workerd、結＝結合、E＝E2E。

| 要件 | 検査 | 段階 |
|---|---|---|
| FR-001 | 7 種類のページの応答に入口がある | 結 |
| FR-002・FR-003・FR-012・FR-015 | 来たページで、題名・始まりの種類が変わる。切り替えても値が残る | 結・E |
| FR-005・FR-006・SC-002 | 感想が本文だけで届き、見ていたページへ戻れる | 単・結・E |
| FR-009・FR-011 | 空の欄と長すぎる欄で送らず、値が残る | 単・結 |
| FR-010 | 確かめる前と、確かめた後に書き換えたときは送らない | 単・結・E |
| FR-013・FR-014・FR-020・SC-008 | 直接・外した・確かめられないが、メールと記録で分かれる | 単・結 |
| FR-016・SC-006 | 職務経歴書の識別子が `/contact` の URL に出ず、送る値に入る。読み込み直しても残る | 単・結・E |
| FR-017〜FR-019・SC-004 | 送れたときだけ `sent` になる。送れなければ `failed` になって値が残り、DM のリンクがある | 単・結・E |
| FR-021・FR-023 | 返信先は、宛先を 1 つだけ持つメールアドレスに限る | 単 |
| FR-022・FR-031・SC-005 | 記録に、書かれた値が無い。理由に宛先が入らない | 単・結 |
| FR-024 | 送り手ごとの上限、24 時間の上限、見えない欄。上限の外では D1 を読み書きしない | 単・W・結 |
| FR-029・FR-030・SC-009 | 照合 ID が重ならず、件名に書かれた値が無い | 単・W |
| FR-025〜FR-028 | 操作が決まった順で知らされ、書かれた値を含まない | E |
| FR-033 | 送信の記録が管理画面に出て、書かれた値は出ない。オーナーでなければ 403 | W・結 |
| FR-032 | 問い合わせ画面からプライバシーのページへ進める | 結 |
| Edge Cases の「続けて送ろうとしても 1 通だけ」 | 送っている間はボタンを押せない。JavaScript なしで結果の画面を再読み込みしたときは 2 通届く。防ぐ仕組みは、列と使い捨ての値が要る割に害が重複の 1 通だけなので持たない（設計原則 9） | 画面 |
| SC-003 | 実際の受信箱に届く | 公開の前の作業 |
| FR-004・FR-007・FR-008・FR-009・FR-010・FR-012・FR-018・FR-019・FR-032 のうち、訪問者に示す言葉と置き場所 | 画面設計で決めた画面で確かめる。値と状態が画面に届くことは、上の行の検査が確かめる | 画面設計の後 |
| SC-007 の読み上げ・スマートフォン | 画面設計の後に手で確かめる | 画面設計の後 |

## 公開の前の作業

1. `synsk.me` を Cloudflare Email Service の送信元のドメインに登録する
2. オーナーのアドレスを、確認済みの宛先にする
3. そのアドレスを、本番の Worker の secret `CONTACT_TO_EMAIL` に置く
4. 本番で相談と感想を 1 通ずつ送り、受信箱に届くことを確かめる（SC-003）。件名が【相談】か【感想】のメールを、迷惑メールにしない設定をする
5. つながりの無いアカウントから、Facebook メッセンジャーと X に DM を送り、届くことを確かめる

1〜3 が済むまで、送信は失敗として扱い、画面は DM を案内する。

## Project Structure

```text
migrations/0035_create_contact_delivery.sql
src/features/contact/
├── domain/        # 値の型、経路の読み取り、入力の確かめ、メールの組み立て、操作の名前、DM のアカウント
├── application/   # send-contact.ts（送るユースケース）
├── server/        # 組み立て、D1、Email Service
└── components/    # 問い合わせの中身、入口、操作の記録
src/shared/server/rate-limit.ts
src/app/contact/   # 画面、Server Action、対象のページの題名を引く関数
src/app/privacy/
```

対象のページの題名は 4 つの機能の読み口から引く。機能どうしは import しない（ADR-0026 の規則 1）ため、引く関数を `src/app/contact/_resolve-page.ts` に置き、ユースケースへ渡す。
