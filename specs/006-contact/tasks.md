# Tasks: 問い合わせ導線

**Input**: `specs/006-contact/` の plan.md・spec.md・research.md・data-model.md・contracts/・quickstart.md

検査の対応は plan.md の「要件と検査の対応」が持つ。

## Phase 1: 土台

- [x] T001 送信の記録の表を migrations/0035_create_contact_delivery.sql に作る
- [x] T002 回数の上限を数える部品を src/shared/server/rate-limit.ts に作り、note の拍手（src/features/note/server/clap.ts）でも使う
- [x] T003 `EMAIL` と `CONTACT_LIMITER` を wrangler.jsonc に、`CONTACT_TO_EMAIL` を .dev.vars.example に足す

## Phase 2: 送る（US1・US2・US4）

- [x] T004 値の型・入力の確かめ・メールの組み立てを src/features/contact/domain/contact.ts に作る
- [x] T005 送るユースケースを src/features/contact/application/send-contact.ts に作る
- [x] T006 D1 と Email Service の実装、組み立てを src/features/contact/server/ に作る
- [x] T007 問い合わせの動きを src/features/contact/components/use-contact-form.ts に作り、仮の画面（contact-form.tsx）で src/app/contact/ につなぐ

## Phase 3: 見ていたページから声をかける（US3）

- [x] T008 入口の部品を src/features/contact/components/contact-entry.tsx に作り、7 種類のページに置く
- [x] T009 対象のページの題名を引く関数を src/app/contact/_resolve-page.ts に作る

## Phase 4: 記録と案内

- [x] T010 操作の名前と、知らせるイベントを作る
- [x] T011 プライバシーのページで示す事実を src/app/privacy/page.tsx に並べる
- [x] T015 送信の記録の一覧を src/app/dash/contacts/page.tsx に作る（FR-033）

## Phase 5: 画面設計の後

- [ ] T012 問い合わせ・入口・プライバシーの仮の画面を、決まった構成・言葉・見た目で置き換える。秘匿化した項目のそばの入口（FR-004）もここで置く
- [ ] T013 読み上げとスマートフォンで、相談と感想を送り終えられることを確かめる（SC-007）

## Phase 6: 公開の前

- [ ] T014 plan.md の「公開の前の作業」を行う
