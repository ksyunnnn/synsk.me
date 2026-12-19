# Contract: 問い合わせ

## 画面 `/contact`

| 検索の値 | 中身 |
|---|---|
| `from` | 入口を置いたページの経路。職務経歴書は `/resume`。無いか、公開ページでなければ、対象のページを示さない |

入口は `ContactEntry`（`src/features/contact/components/contact-entry.tsx`）に、置いたページの経路を渡して作る。見た目と言葉は呼び手が決める。

## Server Action `sendContactAction`

| 項目 | 中身 |
|---|---|
| `kind` | `inquiry` か `feedback` |
| `name`・`contact`・`body` | 書かれた値。上限は 100・200・5,000 文字 |
| `page` | 対象のページの経路。直接開いたときは空 |
| `withPage` | 対象のページを添えるときだけ送る |
| `confirmedContact` | 訪問者が確かめた連絡先 |
| `website` | 人には見えない欄。埋まっていれば送らない |

| 結果 | 意味 |
|---|---|
| `sent` | 送信の仕組みが受け付けた |
| `confirm` | 連絡先を確かめてもらう。まだ送っていない |
| `invalid` | 直す欄と理由を持つ |
| `failed` | 送れなかった |

`sent` のほかは、書かれた値を返す。

画面は `useContactForm`（`src/features/contact/components/use-contact-form.ts`）から、この結果・欄の初めの値・誤り・選んでいる種類・操作の記録を受け取る。

## ブラウザのイベント `synsk:contact-operation`

`window` に `CustomEvent` で届く。`detail` は `name`・`pageType`・`pagePath`・`kind` を持つ。

| `name` | 操作 |
|---|---|
| `contact_entry` | 入口を押した |
| `contact_select_dm` | DM を選んだ |
| `contact_select_form` | フォームを選んだ |
| `contact_start` | 書き始めた |
| `contact_sent` | 送れた |
| `contact_failed` | 送れなかった |
