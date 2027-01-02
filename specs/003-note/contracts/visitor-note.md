# Contract: note のページ（訪問者）

## 経路

| 要求 | 応答 |
|---|---|
| `GET /notes/{slug}`、公開で削除していない note がある | 200。下の DTO の値だけで描画する |
| `GET /notes/{slug}`、note が無い・下書き・下書きに戻した・削除した | 404。`src/proxy.ts` が描画の前に `/notes/{slug}/missing` へ rewrite する。中身を応答に含めない。削除した note の応答を別にするかは plan.md の U10 |
| `GET /notes/{slug}`、D1 から読めない | proxy は判定せずに通し、ページが 500 の画面を返す |
| `GET /notes/{slug}/media/{key}`、公開で削除していない note の、公開した版の本文が指す画像か代表画像 | 200。R2 の原本を変換せずに返す（research.md の R12） |
| `GET /notes/{slug}/clap`、公開で削除していない note | 200。`{ "clapCount": 受けた数 }`。受けていなければ 0（FR-037）。`no-store` |
| `GET /notes/{slug}/clap`、note が無い・下書き・削除した | 404。`no-store` |
| `POST /notes/{slug}/clap`、公開で削除していない note | 200。`{ "clapCount": 足した後の数 }`。ログインを求めない（FR-035） |
| `POST /notes/{slug}/clap`、note が無い・下書き・削除した | 404。数を足さない（FR-036） |
| `POST /notes/{slug}/clap`、別のサイトのページから送らせた（`Sec-Fetch-Site` が `same-origin` でない、無ければ `Origin` が自分でない） | 403。D1 を読まない |
| `POST /notes/{slug}/clap`、送り手ごとの上限を超えた・送り手が分からない・上限を数えられない | 429。D1 を読まない。送り手は `CF-Connecting-IP` で分け、保存しない |
| `GET /notes/{slug}/media/{key}`、それ以外（下書き・削除した note の画像、公開した後に保存した版にだけ置いた画像、別の note の画像、無い key） | 404。中身を返さず、`Cache-Control: no-store` を付ける（FR-026） |

経路の形 `/notes/{slug}` は ADR-0048 から導いた。オーナーの確認は plan.md の U2。

`GET /notes/{slug}` の 200 は `'use cache'` でエッジのキャッシュに載り、404 は `no-store`（research.md の R9）。`revalidate` と `dynamic` は書かない。

## DTO

Repository の実装は `note.status = 'published' AND note.deleted_at IS NULL` の行だけを読み、`note.published_revision_id` の版を詰める。最も新しい版は読まない。画面・`<title>`・OGP・RSC の応答は、この形の値だけを使う。

| 項目 | 元の列 |
|---|---|
| `slug` | `note.slug` |
| `title` | 公開した版の `note_revision.title` |
| `description` | 公開した版の `note_revision.description`（空あり） |
| `summary` | `<meta name="description">` と OGP の説明。`description` があればそれ。空なら、`note.is_first_paragraph_as_description` が 1 の note は公開した版の本文の最初の段落の文字列、0 の note は空（FR-034、research.md の R11・R19） |
| `body` | 公開した版の `note_revision.body`。共有担当の Markdown の部品で描き、生の HTML を通さない（research.md の R11） |
| `publishedAt` | `note.published_at`（初めて公開した日時、FR-013） |
| `cardImage` | `note.card_image` と、`media` のときは `note.card_media_id` の画像。`site` は note 用のサイト共通の 400×400 の画像で、オーナーが用意するまで出さない |
| `media` | 公開した版の本文が指す画像のうち、その note の `media` の行にある `storage_key` の並び。画像の `src` はこの並びにある値だけから作る（research.md の R11・R12） |
| `linkPreviews` | 公開した版の本文の URL が指す `link_preview` の `url`・`title`・`image_url`。カードにするのは行に URL だけを書いた行（research.md の R11）。題を持つ URL は題・ホスト名・画像を添えたカードで、行が無いか題が NULL の URL は URL の文字列のリンクで出す（R13）。X の投稿の URL はこの値を使わず、埋め込みで出す（FR-049） |

DTO が持たないもの: `note_clap.count`（`GET /notes/{slug}/clap` が返す）・`note.uid`・`note.id`・最も新しい版と公開した後に保存した版・`deleted_at`・`syndication.url`（訪問者に見せるかは plan.md の U11）。

## OGP

`docs/CRAWLING.md` の「リンクが貼られたときの見え方」に従う。題は `title`、説明は `summary`。`<meta name="description">`・`og:description`・`twitter:description` に同じ値を出し、`summary` が空なら 3 つとも出さない（FR-034）。`twitter:title` も `title` にする。書かないと root layout のサイトの題と説明を引き継ぐため。`twitter:card` は `summary`（plan.md の U8）。`twitter` を書くと root layout の `twitter` を丸ごと置き換えるため、`twitter:creator` は root layout の値を引き継ぐ。画像は `cardImage` が `media` のとき、`/notes/{slug}/media/{key}`（縮めない原本）を `og:image` と `twitter:image` に 1 つずつ出す。`site` のときは画像のタグを出さない（research.md の R12）。

## 検査

- 結合: note のページの HTML と RSC の応答に、直近の一覧の項目が含まれない。一覧は、ページを開いた後に `GET /activities/recent`（[一覧の契約](../../005-feed/contracts/visitor-feed.md)）から読む（FR-041）
- 結合: 公開した note への拍手で数が 1 ずつ増え、下書き・削除した・無い note には 404（FR-035・FR-036）。`/notes/{slug}/clap` の応答はすべて `no-store`
- 結合: 本文に書いた `<script>` などの HTML が、応答の中で HTML の要素にならない（U4 の決定）
- 結合: 下書き・下書きに戻した・削除した note の `/notes/{slug}` が 404 で、HTML と RSC の応答に題・説明文・本文が含まれない（SC-001、User Story 1 の 1、User Story 2 の 1・3）
- 結合: 公開した後に保存して公開し直していない版の題・説明文・本文が、`/notes/{slug}` の応答に含まれない（FR-012・SC-001）
- 結合: 公開し直した後、同じ URL で直した本文が出て、`publishedAt` が変わらない（User Story 1 の 5、SC-004）
- 結合: 公開した版の本文に無く代表画像でもない画像、下書きと削除した note の画像の経路が中身を返さず `no-store` を持つ（FR-026・SC-001、User Story 5 の 4・5）
- 結合: 説明文が空の note で、本文の最初の段落を使う note は段落が 3 つの説明に出て、使わない note は 3 つの説明のタグが無い（FR-034）
- 結合: URL カードを含む note の表示で、参照先への取得が 0 回（SC-005）。`createTestHarness()` は Worker から外への要求を数える手段を持たないため、取りに行けば行が増える URL を書いた note を表示し、前後で `link_preview` の行の数が変わらないことを確かめる。訪問者の経路の組み立て用の関数は取得の部品を受け取らない
