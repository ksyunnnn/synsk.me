# Quickstart: 問い合わせ導線

## 検査

```bash
npm test
npm run test:workers
npm run test:integration
npm run test:e2e -- contact
```

## 手元で動かす

1. `.dev.vars` に `CONTACT_TO_EMAIL` を入れる。手元ではメールを外へ送らず、`wrangler dev` がファイルに書き出して場所を表示する
2. `npm run preview` で起動する
3. `/about` の入口から `/contact` へ進み、相談を送る。1 回目は `status: confirm`、2 回目は `status: sent` になる
4. `CONTACT_TO_EMAIL` を空にして送る。`status: failed` になり、書いた値が残る

## 送信の記録を見る

```bash
npx wrangler d1 execute synsk-me --remote --command "SELECT * FROM contact_delivery ORDER BY id DESC LIMIT 20"
```

届いたメールの件名の 4 文字を、`reference` と見比べる。
