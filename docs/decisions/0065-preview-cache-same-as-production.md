---
status: accepted
date: 2027-01-01
decision-makers: synsk
consulted: Claude Code
---

# プレビュー配信の公開ページを、本番と同じくキャッシュする

## Context and Problem Statement

[ADR-0041](./0041-preview-no-store.md) は、プレビュー配信の応答を、ホスト名で見分けてすべて `no-store` にし、キャッシュの動きは本番で確かめるとした。2026-10-16 の時点では、プレビュー配信で Workers Cache が働いていなかった。

2026-12-30 に確かめた事実は次のとおり。

- プレビュー配信で Workers Cache が働き、`/` と `/activities` の 2 回目が `cf-cache-status: HIT` を返した。ADR-0041 の書き換えは Worker の入口の外側で働くが、キャッシュは入口の内側の応答を持つため、`no-store` が効いていなかった
- 認証を付けない要求は、Access のログインへ移された。Cloudflare の文書には、Access の確かめがキャッシュより先に働くとの記述を見つけていない

プレビュー配信の公開ページを、キャッシュしてよいか。

## Decision Drivers

* キャッシュに関わる変更を、本番に出す前に確かめられる
* キャッシュを禁じるのは、機密を含む応答である
* プレビュー配信の動きを本番に近づける

## Considered Options

* 公開ページを本番と同じくキャッシュする
* プレビュー配信の Workers Cache を、設定で切る

## Decision Outcome

Chosen option: "公開ページを本番と同じくキャッシュする", because キャッシュの動きを、マージの前に確かめられる。

* 応答をキャッシュに残すかは、プレビュー配信でも本番でも、応答の中身で決める。ホスト名で分けない
* プレビュー配信の全体にかける Access は、キャッシュを禁じる理由にしない
* オーナーだけが見る画面と、公開していない内容を含む応答は、プレビュー配信でも残さない
* 静的ファイルも本番と同じヘッダで返す
* Worker の入口 `worker/index.ts` は残す。ADR-0041 が置いた応答の書き換えだけをやめる

### Consequences

* Good, because キャッシュに載るか、操作の後に消えるかを、プレビュー配信で確かめられる
* Good, because プレビュー配信だけの分かれ道が、コードと設定から無くなる
* Good, because プレビューのキャッシュは本番と分かれており、本番の応答に触れない（More Information の Cloudflare の文書）
* Bad, because まだ公開していない見た目の公開ページが、プレビューのエッジに残る。認証なしの要求に返らないことは、Access がキャッシュより先に働くことに頼る

### Confirmation

- `scripts/verify-deploy.mjs` が、プレビュー配信で、`/` の 2 回目が HIT を返すこと、キャッシュに載った `/` も認証なしでは Access のログインへ移されること、`/dash` と存在しない note が `no-store` で HIT を返さないことを検査する。プレビュー配信に対しては、手で実行したときだけ走る。Access の設定は PR と関わりなく変わりうるため、PR ごとに走らせても、後から外れたことには気づけない
- `tests/integration/private-responses.test.ts` が、プレビュー配信のホスト名でも、公開ページの応答がキャッシュしてよい形であることを検査する

## Pros and Cons of the Options

### 公開ページを本番と同じくキャッシュする — 採用

* Good, because 本番と同じ経路を通る
* Bad, because ADR-0041 の「何もキャッシュに残さない」を改める

### プレビュー配信の Workers Cache を、設定で切る

`wrangler.jsonc` の `previews` の節は `cache` を受け付ける。

* Good, because ADR-0041 の判断を保てる
* Bad, because キャッシュの動きを、本番に出すまで確かめられない

## More Information

この決定の拠り所にした文書。引用は 2027-01-01 に原文で確かめた。

- Cloudflare [Workers Cache](https://developers.cloudflare.com/workers/cache/)。キャッシュに関わる変更を、プレビューで試せるとする
  > Each Preview caches independently of your production deployment, so testing a cache-affecting change in a Preview never touches production's cached responses.
- The Twelve-Factor App [Dev/prod parity](https://12factor.net/dev-prod-parity)。本番の前の環境を、本番に近づける
  > Keep development, staging, and production as similar as possible
- OWASP ASVS 5.0 [V14 Data Protection](https://github.com/OWASP/ASVS/blob/v5.0.0/5.0/en/0x23-V14-Data-Protection.md) の 14.2.2 と 14.3.2。キャッシュを防ぐ対象を、機密のデータ（sensitive data）とする
  > Verify that the application prevents sensitive data from being cached in server components, such as load balancers and application caches, or ensures that the data is securely purged after use.
