# Research: 問い合わせ導線

## Contents

- R1: メールの送り方
- R2: 送信の記録の置き場
- R3: 自動のプログラムへの守り
- R4: 対象のページの渡し方
- R5: 連絡先の確認の作り方
- R6: 操作の記録のつなぎ方

## R1: メールの送り方

- **Decision**: Cloudflare Email Service の Workers の binding（`EMAIL`）で、テキストだけのメールを送る。宛先は secret `CONTACT_TO_EMAIL`
- **Rationale**: 確認済みの宛先への送信は Workers Free で使え、無料である（[Pricing](https://developers.cloudflare.com/email-service/platform/pricing/)）。鍵を持たずに済む。リポジトリは公開されているため、宛先はコードに書かない
- **Alternatives considered**: 外部のメール送信のサービスは、鍵の管理と、内容を渡す相手が増える

`send()` は `messageId` を返し、失敗は `code` を持つ Error を投げる（[Workers API](https://developers.cloudflare.com/email-service/api/send-emails/workers-api/)）。記録には `code` だけを残す。

## R2: 送信の記録の置き場

- **Decision**: D1 の表 `contact_delivery`
- **Rationale**: 送る前に行を作ることで、24 時間の送信の数を数えられ、照合 ID の重なりを UNIQUE で防げる。期限で消えない
- **Alternatives considered**: Workers Logs は最長 7 日で消え（[Workers Logs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/)）、送信の数を数えるのに使えない

## R3: 自動のプログラムへの守り

- **Decision**: 見えない欄、送り手ごとの上限（Rate Limiting の binding、60 秒に 5 回）、全体の上限（D1、24 時間に 50 通）の 3 つを重ねる
- **Rationale**: Rate Limiting の binding の期間は 10 秒か 60 秒だけで（[Rate Limiting](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)）、送り手を変えて送られると止まらない。全体の上限が、オーナーに届く数を必ず止める
- **Alternatives considered**: Cloudflare Turnstile は、外部のスクリプトを読み込み、JavaScript なしで送れなくなる。迷惑な送信が 24 時間の上限に届くようになったら足す

全体の上限に達すると、ほかの訪問者も 24 時間の枠が空くまで送れない。そのときも画面は DM を案内する。

止めた送信の記録も、D1 を読み書きする前に送り手ごとの上限を確かめる。確かめずに記録すると、止めるはずの大量の送信が D1 の 1 日の枠を使い切り、サイトのほかのページも開けなくなる。上限を超えた分と、数えられなかった分は記録に残らない。

送信の仕組みの失敗は、送った数とは別に数える。同じ枠で数えると、短い障害の間の失敗で、直った後に送れる数が減る。失敗の枠も使い切ると、直った後も 24 時間の枠が空くまで送れない。

## R4: 対象のページの渡し方

- **Decision**: `/contact?from=<経路>`。職務経歴書だけは `from=/resume` とし、識別子を含む経路を `sessionStorage` で渡す
- **Rationale**: 題名はサーバーが経路から引くので、書き換えられた題名を受け取らない。識別子を URL に出さない（FR-016）
- **Alternatives considered**: Referer は、職務経歴書の `Referrer-Policy: no-referrer` で届かない

`sessionStorage` を使えないとき、入口を新しいタブで開いたとき、ページの JavaScript が動く前に入口を押したときは、どの職務経歴書かが分からないことがある。そのときも「職務経歴書」から来たことは届く。

問い合わせ画面は受け取った経路を `sessionStorage` からすぐ消し、開いている履歴の項目（`history.state`）に移す。履歴の項目は画面を開くたびに分かれるので、読み込み直しても残り、別の職務経歴書と取り違えない。

実験ページの経路は、URL ではなく layout の下の segment から作る。短い URL（`next.config.js` の rewrites）で開いても、同じ実験ページになる。

## R5: 連絡先の確認の作り方

- **Decision**: 1 回目の送信にサーバーが「確かめてほしい」と返し、確かめた連絡先を 2 回目に添える。添えた値と連絡先が違えば、もう一度確かめる
- **Rationale**: JavaScript なしでも同じ確認が働き、確かめた後に書き換えた連絡先を見逃さない

## R6: 操作の記録のつなぎ方

- **Decision**: ブラウザのイベント `synsk:contact-operation` で知らせる
- **Rationale**: 送り先を持たずに済み（FR-028）、計測のツールはイベントを聞くだけでつながる
