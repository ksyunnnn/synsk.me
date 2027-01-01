# Research: 職歴と実績

plan.md の Technical Context の不明点と、使う道具の決め方を置く。各項目は「決めたこと・理由・退けた案」の順に書く。決められないものは「未決」として理由と止める範囲を書く。未決の一覧は plan.md の「未決」が持つ。

## Contents

- R1 スキーマの前提
- R2 D1 への読み書き
- R3 行の型（#188 が未決）
- R4 オーナーの判定
- R5 秘匿化の選別をどこで行うか
- R6 識別子（slug）の uid
- R7 同時編集の楽観ロック
- R8 削除の順序
- R9 個人の組織
- R10 機能の切り方
- R11 管理画面の部品（headless のライブラリが未決）
- R12 キャッシュと 404・403
- R13 経験年数と期間の重なり
- R14 本文と画像
- R15 職歴を訪問者に出す場所
- R16 編集中の内容の保持
- R17 管理画面の URL の識別子

---

## R1 スキーマの前提

- 決めたこと: `migrations/0001`〜`0007` に `migrations/0008_rebuild_career_project_and_resume.sql` と `migrations/0009_add_status_to_career_and_project.sql` と `migrations/0011_add_uid_for_dash_url.sql` を当てたスキーマを前提にする。D1 を使う検査（workerd・結合・E2E）は、このスキーマを当てた D1 で回す
- 理由: 0008 が、spec の FR-001（秘匿化した組織名は空にできる）・FR-010・FR-015（既定で秘匿化）・FR-033・FR-034（月まで）を列に反映する
- 退けた案: 0007 までのスキーマで作る。`organization.name_masked` が NOT NULL、`skill.years_override` が年の整数で、FR-001・FR-034 を満たせない

## R2 D1 への読み書き

- 決めたこと: ORM とクエリビルダを使わず、`env.DB.prepare()`・`bind()`・`batch()` を Repository の実装（機能の `server/`）の中だけで使う。複数の文をまとめて書くときは `batch()` を使う
- 理由: ADR-0035（#78 の結論）。`batch()` は「Batched statements are SQL transactions」で、1 文が失敗すると「it aborts or rolls back the entire sequence」（[D1 Database API](https://developers.cloudflare.com/d1/worker-api/d1-database/)、2026-11-04 に確認）
- 退けた案: ORM（ADR-0035 が退けた）

## R3 行の型（#188 が未決）

- 決めたこと: 表の行の型は、表ごとに 1 つの Repository の実装のファイルの中だけで書き、そこで domain の型に詰め替える。CHECK で守る値の一覧（`project_kind.kind` の `develop`・`host`・`talk`・`other`）は、domain に `as const` の配列で 1 か所に置く
- 理由: #188 がどちらに決まっても、差し替える場所が Repository の実装の行の型と、CHECK の値の配列の 2 か所に限られる。手で書いた行の型が実物と食い違うことは、本物の migration を当てた workerd の検査で補う（ADR-0035 の Consequences）
- 未決: 型を生成するか、生成するなら何で作るか（#188）。止めるタスクは無い

## R4 オーナーの判定

- 決めたこと: ログインは Cloudflare Access が行う（ADR-0013、`design/guidelines.md` の Managing accounts）。アプリケーションは、`/dash` 配下の画面を返す前と、書き込みの Server Action の先頭で、`Cf-Access-Jwt-Assertion` の JWT を `jose` で検証する。確かめるのは署名・発行元・aud・期限・メールアドレスがオーナーのものであること。設定値は Worker の secret（`ACCESS_ISSUER`・`ACCESS_AUD`・`ACCESS_OWNER_EMAIL`）に置き、どれかが欠ければオーナーとみなさない
- 理由: ADR-0036。Server Action は経路に縛られないため、Access だけでは書き込みを守れない
- 置き場: `src/shared/server/author.ts`。使い手は `career`・`project`・`education`・`skill`・`organization` の管理画面と、002・003 の管理画面（constitution IX の 2 つ目の使い道）
- 検査: 単体で検証の分岐（JWT なし・署名違い・aud 違い・期限切れ・別のメールアドレス・設定値の欠け）を確かめる。結合で JWT のない `/dash` が 403、JWT のない書き込みが何も書かないことを確かめる。テスト用の鍵と公開鍵のサーバは `tests/support/access.ts` を使う
- 退けた案: Access だけに任せる（ADR-0036 が退けた）

## R5 秘匿化の選別をどこで行うか

- 決めたこと: 訪問者向けの実績の取り出しは、Repository の実装の中で `is_masked` を見て、出してよい列だけを SELECT し、訪問者向けの DTO に詰める。秘匿化した実績では、`title`・`organization.name`・`description`・`url`・`card_media_id` と画像を SELECT しない
- 理由: ADR-0029（取り出すときに確かめる）、ADR-0028（DTO）、constitution の Allowlist Visibility。読まない値は応答に混ざらない
- 出してよい値は spec の FR-026: 秘匿化した題・秘匿化した組織名・期間・種類・使ったスキル（実績）。ページの `<title>` と OGP にも同じ DTO の値だけを使う
- 決定（2026-11-04、オーナー。plan.md の U2）: 秘匿化した実績が、秘匿化した組織名の無い組織を指すときは、その実績を訪問者に出さない（実際の組織名を出す代わりに、無い識別子と同じ 404 にする）。アプリケーションが保存のときに止めるが、DB のトリガは足さないため、取り出すときにも条件にする
- 退けた案: 全列を読んで画面で外す（ADR-0029 が退けた）

## R6 識別子（slug）の uid

- 決めたこと: 新しい実績と、秘匿化に切り替えた実績の識別子は `crypto.randomUUID()` の値にする。36 文字の英小文字（16 進）・数字・ハイフンで、FR-013 の形（1〜100 文字、`[a-z0-9-]`）と `project.slug` の CHECK に収まる
- 理由: FR-013 は題や組織名から推測できない uid を求める。Workers の Web Crypto が持つ（[Web Crypto](https://developers.cloudflare.com/workers/runtime-apis/web-crypto/)）
- 秘匿化した実績の識別子を書き換える要求は、アプリケーションで拒む（FR-013）
- 退けた案: id を使う（ADR-0016 と migration 0003 の注釈が、URL に id を出さないとする）

## R7 同時編集の楽観ロック

- 決めたこと: 編集の画面を開いたときの `updated_at` を隠しフィールドで持ち、保存は `UPDATE … SET …, updated_at = ?新しい値 WHERE id = ? AND updated_at = ?開いたときの値` で行う。新しい値はアプリケーションが `new Date().toISOString()` で作る。同じ `batch()` の後続の文（`project_skill` の入れ直しなど）は `WHERE EXISTS (SELECT 1 FROM project WHERE id = ? AND updated_at = ?新しい値)` を付け、UPDATE が当たらなければ何も書かない。UPDATE の `meta.changes` が 0 なら、保存を止め、送られた内容をフォームに戻して知らせる
- 理由: spec の FR-042。note と同じ楽観ロックにする。根拠は Fowler の Optimistic Offline Lock と RFC 9110 §13.1.1。`updated_at` の形は `toISOString()` と migration の CHECK（`%Y-%m-%dT%H:%M:%fZ`）で同じ。updated_at のトリガは `NEW.updated_at IS OLD.updated_at` のときだけ働くため、アプリケーションが入れた値を上書きしない
- 対象: 職歴・実績（FR-042）。学歴・組織・スキルは FR-042 の対象に無いため付けない
- 限界: 2 つの保存が同じミリ秒に当たると見分けられない。オーナー 1 人の操作では起きにくいとみなす
- 退けた案: 版の列を足す（列を足さず、`updated_at` で比べる）

## R8 削除の順序

- 決めたこと: 物理削除は 1 つの `batch()` で、子の行を先に消すか空にしてから親を消す
  - 実績: `resume_project.project_id` を NULL にする → `project.card_media_id` を NULL にする → `project_skill` を消す → `media`（持ち主が実績）を消す → `project` を消す。R2 の画像は D1 の削除が成功した後に消す
  - 職歴: `resume_career.career_id` を NULL にする → `media`（持ち主が職歴）を消す → `career` を消す
  - 学歴: `resume_education.education_id` を NULL にする → `education` を消す
  - スキル: `project_skill` を消す → `skill` を消す。`resume_project_skill` と `resume_skill_override` は名前を写して持つため触らない。子のスキルを持つ親のスキルは消さずに知らせる（FR-031）。子の `parent_id` を空にして消すと、子が親を黙って失い、親の経験年数を求められなくなるため
  - 組織: 職歴・実績が指していれば消さずに知らせる（FR-006）
- 理由: 外部キーはすべて NO ACTION で、子の行が残ると削除がエラーで止まる（migration 0003 の冒頭）。職務経歴書の行は残し、写した行の *_id を先に空にする（spec の Edge Cases）
- R2 と D1 のずれ: D1 を先に消し、R2 の削除に失敗しても画像は訪問者に出ない（持ち主の行が無いため配らない）。ずれの扱いは未決のまま
- 退けた案: CASCADE（表を作り直す migration で、子の行が黙って消える。migration 0003 の冒頭）。子を持つ親のスキルを消すとき、子の `parent_id` を先に空にする（[issue #399 の決定](https://github.com/ksyunnnn/synsk.me/issues/399#issuecomment-7212709204)）

## R9 個人の組織

- 決めたこと: 個人の組織の `organization.id` を、`src/shared/domain/organization.ts` の定数に置く。値は、本番の D1 にオーナーが個人の組織を登録した後、その行の id を書く。プレビューと検査の D1 は、同じ id で個人の組織を入れる
- 理由: spec の FR-041。コードの定数で見分け、スキーマに印を足さない。名前は変わりうるため、名前でなく id で見分ける
- 使い手: 002 の職務経歴書。001 の中では、組織の削除の画面で個人の組織を消せないようにする
- 退けた案: 組織名で見分ける（名前を変えると見分けられない）

## R10 機能の切り方

- 決めたこと: ADR-0027 の決まり（もの（データ）の名前で切る）に従い、`src/features/` に `project`・`career`・`education`・`skill`・`organization` を置く。組織の選択肢と「選ぶか作る」の処理は `career` と `project` の両方が使うため、`src/shared/domain/organization.ts` と `src/shared/server/organization-repository.ts` に置く。期間の計算は `skill`・`career`・002 の職務経歴書が使うため `src/shared/domain/period.ts` に置く
- 理由: ADR-0026 の依存の向き（機能どうしは import しない、複数の機能で使うものは `shared/`）。機能をまたいで要る値は、各機能の Repository の実装が SQL で読む
- 確認を求めること: ADR-0027 が挙げる名前は `activity`・`note`・`project`・`career`・`resume` の 5 つで、`education`・`skill`・`organization` は挙げていない。この plan は決まりを当てはめて足す
- 退けた案: すべてを `career` に入れる（ADR-0027 が `project` と `career` を分ける）

## R11 管理画面の部品（headless のライブラリが未決）

- 決めたこと: 入力は、ネイティブの要素（`input`・`select`・`textarea`・`input type="date"`・`input type="checkbox"`）と `<form action={Server Action}>` で作る。JavaScript なしでも保存できる
- 未決: headless のライブラリをどれにするか。`design/guidelines.md` の Components と ADR-0026 は headless のライブラリに任せるとするが、ライブラリを決めた記録は無い。ADR-0032 は例に Base UI と shadcn/ui を挙げる。`components.json`（shadcn/ui の設定）はあるが、headless のライブラリは `package.json` に無い
- 止める範囲: 組織名の入力（FR-002 の、自由に入力でき選択肢を出す部品）。ネイティブの `<input list>` と `<datalist>` で満たすかも、この未決に含める
- 置き場: ライブラリに見た目をかぶせた部品は `src/shared/components/` に置く（ADR-0026）

## R12 キャッシュと 404・403

- 決めたこと: 秘匿化しない実績のページ（`/projects/[slug]`）は、`'use cache'` でエッジのキャッシュに載せる。秘匿化した実績のページと管理画面は載せない。寿命と写しの消し方は specs/005-feed/research.md の R9 と同じ。データを読んでから決まる 404（識別子の実績が無い）と 403（オーナーでない `/dash`）は `src/proxy.ts` が描画の前に決め、`notFound()` か `forbidden()` を呼ぶだけのページへ rewrite する。`export const revalidate` と `export const dynamic` は書かない
- 付ける場所: `'use cache'` は、識別子だけを受け取る部品に付ける。ページに付けると、vinext 1.4.9 は検索の値もキャッシュの鍵に含め、応答を載せない
- 理由: 要求ごとの描画が Workers Free の CPU 時間の上限を超える（issue #538）。秘匿化した実績は、隠した情報に関わるページの写しを残さないために載せない（オーナー、2026-12-25）。秘匿化を切り替えると識別子が変わり、古い URL は、写しが残っていても `src/proxy.ts` が次の要求から 404 にする（FR-043）
- ほかのページに出る題: 一覧と前後のリンクに出る題は、保存の後に写しを消して新しくする。写しを消し損ねたときと、切り替える前の値で作っている途中の写しが消した後に載ったときは、トップ・`/activities`・前後のリンクに、切り替える前の題が長くて 1 時間残る。実績と note の詳細ページの直近のアクティビティは写しに入れず、ページを開いた後に `GET /activities/recent`（`no-store`）から読むため、残らない（issue #569）。保存の後に 2 回消す形は、消す回数の上限を倍の速さで使い、消し損ねを増やすため採らない。無くすには、ほかのページの題を写しに入れず、後から出す
- proxy の作り直し: note に固有の部分（`/notes/:slug`、`/dash/notes/*`）は 003 が持つため入れない。matcher は `/projects/:slug`・`/dash`・`/dash/:path*`

## R13 経験年数と期間の重なり

- 決めたこと: 計算は副作用の無い関数にし、`src/shared/domain/period.ts` に置く。入力は期間（始まりの日・終わりの日または空）の並びと、求める日。期間を始まりの日で並べ、重なるものをつないでから長さを足す。求めた値は保存しない（FR-033）。上書きの月数があればそれを使う（FR-034）。表示は年と月（例: 5 年 11 か月）
- 決定（2026-11-04、オーナー。spec の FR-033）: 経験年数は月を単位に数え、日付の日の部分を使わない。各期間の始まりの月から終わりの月までを両端を含めて数え、終わりの日が空なら日本時間（Asia/Tokyo）の今月までを数える。期間が重なる月は 1 回だけ数える。例: 2020-04-01〜2022-03-31 は 24 か月で、2 年 0 か月
- 未決（オーナーに確かめる）: 職歴と実績の期間が端の日だけ接するとき、重なるとみなすか（FR-017・FR-035）。上の決定は経験年数の数え方で、この判定を含まない
- 止める範囲: 職歴の実績と職歴のスキルの求め方

## R14 本文と画像

- 決めたこと: 本文は `career.description`・`project.description` に文字列で持つ。画像の記録は `media` に持ち、持ち主の列は職歴か実績のどちらか 1 つ（migration 0005）。代表画像は `project.card_media_id` で、その実績の画像だけを指す（複合の外部キー）。秘匿化した職歴・実績の画像は配らない（FR-030）
- 決定（2026-11-09、オーナー。plan.md の U4）: 本文は Markdown で書き、生の HTML を通さない。本文の中の画像は media の id で指し、キャプションを添える
- 決定（2026-11-11、オーナー）: 本文の画像の URL の欄に http か https の外の URL を書いた画像も、秘匿化していない表示で画像として出す。秘匿化した職歴・実績は本文を出さないため、外の URL も応答に含めない（[ADR-0054](../../docs/decisions/0054-external-images-in-markdown-body.md)）
- 決定（2026-11-09、オーナーから任された Claude。plan.md の U5）: R2 に原本を置き、Worker が見せてよいかを確かめてから、変換せずに返す。公開していない画像の応答には `Cache-Control: no-store` を付ける。形式は JPEG・PNG・WebP・GIF で、SVG は受けない。大きさは 1 枚 10 MB まで
- 配る URL（この plan の案）: 実績の画像は `/projects/[slug]/media/[id]` で `project` の Repository が確かめて配る。職歴の画像は、職歴を訪問者に出す 005・002 が配る。決めるのは tasks.md の T076
- 未決: 画像の追加の回数の上限の値。constitution II は費用のかかる処理に量と回数の上限の値を求め、U5 は大きさだけを決めた。止める範囲は画像の追加（FR-027・FR-028）
- 決定（2026-11-04、オーナー。spec の FR-021）: 伏せた見た目の本文の形は、本文の場所に「非公開」と出し、問い合わせの場所への導線を置く。導線は問い合わせの場所のページ（別の spec）ができてから足す
- 置き場: R2 は `wrangler.jsonc` の binding `MEDIA`（バケット `synsk-me-images`）。読み書きは `src/shared/server/media-storage.ts` に閉じ込める（constitution VIII）。使い手は `project`・`career`・003 の note・004 の life event

## R15 職歴を訪問者に出す場所

- 決めたこと: 001 は、職歴を訪問者に出すページを持たない。訪問者に職歴を出す場所は一覧（005）と職務経歴書（002）で、005 の spec の User Story 2 と FR-012〜FR-014 が、一覧の応答での職歴の秘匿化を確かめる。001 の検査は、職歴の保存の決まり（既定で秘匿化・秘匿化した組織名の必須・期間）までとする
- 理由: spec の Assumptions（一覧の spec が職歴と実績を一覧に並べる）、ADR-0044（一覧はビューで読み、秘匿化の決まりはビューの中に書く）。constitution III により、001 の中で検査を対応させられない訪問者側の職歴の要件（FR-009・FR-020、FR-021・FR-022・FR-030 の職歴の部分、User Story 2 の 3）は 001 の範囲から外し、005 で確かめる
- 決定（2026-11-04、オーナー）: 職歴は一覧（005）の中で見せるだけで、職歴の一覧のページ（`/career` など）は持たない

## R16 編集中の内容の保持

- 決めたこと: 001 の入力の画面（職歴・実績・学歴・組織・スキル）は、保存していない入力を持たない。再読み込みすると、D1 に保存した値を出す
- 理由: 保存していない入力を端末に残すことは note だけの要件で、003 の spec の FR-018 が持つ（2026-11-11、オーナー。[issue #219 のコメント](https://github.com/ksyunnnn/synsk.me/issues/219#issuecomment-6772355317)）

## R17 管理画面の URL の識別子

- 決めたこと: 管理画面で 1 行ずつ開く画面の URL は、その行の `uid` で表す（`/dash/<コレクション>/{uid}`、`/dash/resumes/{uid}/<種類>/{rowUid}`）。`uid` は `organization`・`career`・`project`・`skill`・`education`・`resume`・`resume_career`・`resume_project`・`resume_education` が持つ。編集と削除のフォームの隠しフィールドも `uid` を送り、Server Action が `uid` から主キーを引く。主キー（`id`）は URL にも隠しフィールドにも出さない
- 列の形: `migrations/0011_add_uid_for_dash_url.sql`。16 バイトの乱数の 16 進表記（32 文字）を DB の DEFAULT が入れ、NOT NULL・UNIQUE・形の CHECK を持ち、書き換えをトリガで拒む。アプリケーションは `uid` を作らない
- 理由:
  - ADR-0048 の Decision Outcome は「主キーは URL に出さない」とし、管理画面を `/dash/` 配下に置くとする。管理画面の URL も対象に含む
  - `project.slug` は、オーナーが書き換えられ、秘匿化に切り替えると新しい uid に戻る（spec の FR-013）。`resume.slug` は、限定公開用では URL を出し直すと新しい uid に書き換わり（002 の spec の FR-040）、公開用はオーナーが書き換えられる（002 の spec の FR-039）。どちらも管理画面の URL に使うと、書き換えのたびに開いている管理画面の URL が別の行を指すか、どの行も指さなくなる。書き換えない `uid` を別に持つ
  - `resume.slug` は、限定公開用では URL を開く鍵を兼ねる（002 の research.md の R5）。管理画面の URL に使うと、鍵がブラウザの履歴など管理画面の外にも残る。docs/SOFTWARE_DESIGN.md の設計原則 1（守る over 手軽さ）
  - 列の名前は、意味ごとに 1 つにする（docs/SOFTWARE_DESIGN.md の「列の名前を意味ごとに1つにする」）。訪問者向けの URL の識別子は `slug`、管理画面の URL の識別子は `uid` と呼び分け、どの表でも同じ名前にする
  - DB の DEFAULT が入れるのは、職務経歴書に行を写す文を含む、どの INSERT でも入れ忘れないため。0003 が `created_at` を DB に入れさせるのと同じ考え。SQLite の `randomblob(N)` は N バイトの擬似乱数を返す（[Built-In Scalar SQL Functions](https://sqlite.org/lang_corefunc.html#randomblob)、2026-11-08 に確認）。CREATE TABLE の DEFAULT は括弧で囲んだ式を取れるが、ALTER TABLE ADD COLUMN の DEFAULT は取れない（[ALTER TABLE](https://sqlite.org/lang_altertable.html#altertabaddcol)、2026-11-08 に確認）ため、表を作り直す
- 検査: workerd で列と DEFAULT と書き換えの拒否を確かめる（`tests/workers/migrations.test.ts`）。結合で、作り手が開く管理画面のリンク・redirect 先・隠しフィールドに数字だけの識別子が出ないことを確かめる（`tests/integration/dash-url-without-id.test.ts`）
- 退けた案:
  - `project.slug`・`resume.slug` を管理画面の URL に使い、持たない表にだけ `uid` を足す。書き換えのたびに管理画面の URL が変わる。表ごとに識別子の名前が分かれる
  - URL だけを `uid` にし、隠しフィールドは主キーのまま送る。保存の後の redirect 先を作るのに `uid` を別に引くことになり、主キーを画面に出し続ける
  - アプリケーションが `crypto.randomUUID()` で `uid` を作る（R6 の識別子と同じ作り方）。写した行を入れる文のすべてに値を渡すことになり、渡し忘れを DB が拒めない
