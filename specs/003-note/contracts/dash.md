# Contract: note の管理画面と書き込みの操作

## 共通

001 の [contracts/dash.md](../../001-career-and-project/contracts/dash.md) の「共通」に従う（`src/proxy.ts` の 403 と `no-store`、ページと Server Action の先頭でのオーナーの確認、`<form action={Server Action}>`、失敗の結果は項目ごとの理由と送られた値、uid で開くことと無い uid の 404）。結果の型は `src/shared/domain/action-result.ts` の `ActionResult` を使う。

003 で足すこと:

- 保存と過去の版に戻すは、開いたときの最も新しい版の uid を隠しフィールドで送る。その note の最も新しい版と違えば何も書かず、`conflict` の結果で送られた値を返す（FR-020、research.md の R4）。比べるのは版で、`note.updated_at` は送らない
- 失敗の理由の「無い・削除した」「戻す版がその note に無い」「その note の転載先に無い」は `ActionResult` に入れず、ユースケースの `not-found` として返し、Server Action は一覧（`/dash/notes`）へ 303 で移す。001 の `editProject` と同じ形（`src/features/project/server/actions.ts`）
- 公開・下書きに戻す・削除・元に戻す・代表画像の出どころ・転載先の操作は、開いたときの版を送らない（research.md の R5。公開でも比べるかは plan.md の U6）
- 削除した note の画面も `/dash/notes/{uid}` で開ける。削除した note の画面は、中身を読み取りだけで出し、「元に戻す」だけを置く
- 過去の版の画面（`/dash/notes/{uid}/revisions/{revisionUid}`）は、版が無いか、その note に属さなければ `src/proxy.ts` が `/dash/notes/{uid}/revisions/{revisionUid}/missing` へ rewrite する（404）
- 編集の画面は、共有担当の `DraftRetainingForm`（`src/shared/components/draft-retention.tsx`）で、書きかけの内容をその端末に持つ。`version` に開いた版の uid を渡す。部品は送信で消し、`saved` 以外の結果（`conflict` を含む）が返ると送った値を持ち直す（research.md の R10）

## 画面

| 経路 | 中身 | 要件 |
|---|---|---|
| `/dash` | note の一覧への入口を足す | — |
| `/dash/notes` | note の一覧。最も新しい版の題・識別子・状態・削除したか。削除した note も出す | FR-001・FR-016 |
| `/dash/notes/new` | 作成。識別子・題・説明文・本文 | FR-001・FR-002・FR-005 |
| `/dash/notes/{uid}` | 編集。識別子（一度でも公開したら読み取りだけ）・題・説明文・本文・開いた版の uid。公開・下書きに戻すの操作、説明文が空のときに本文の最初の段落を説明に使うか、画像の区画（一覧・足す・代表画像の設定と解除）、転載先の一覧と足す・外す、版の一覧・見た目の確認・削除へのリンク。保存を止めたときの知らせ。公開した版より新しい版があれば「未公開の変更あり」。初めて公開するときと、保存していない入力があるまま公開するときは、送る前に確かめる（JavaScript が動く前は確かめない） | FR-003・FR-005〜FR-007・FR-011・FR-014・FR-020・FR-021・FR-024・FR-031・FR-034・FR-047・FR-048 |
| `/dash/notes/{uid}/revisions` | 版の一覧。保存した日時の新しい順。最も新しい版に印。公開した版の印は note が公開で削除していないときだけ付ける | FR-008・FR-014・FR-016 |
| `/dash/notes/{uid}/revisions/{revisionUid}` | 過去の版の題・説明文・本文（保存したときのまま）と「この版に戻す」 | FR-008・FR-009 |
| `/dash/notes/{uid}/preview` | 最も新しい版を訪問者に見せたときの見た目。訪問者向けと同じ部品で描く。状態と削除に関わらず出す。描く前に、URL だけの段落のうち参照先の情報を持たない URL（X の投稿を除く）を取って `link_preview` に書く（上限は plan.md の「参照先への取得の上限」）。X の投稿を除く URL だけの段落ごとに「取り直す」を置く。取り直したときは「参照先の情報を取り直しました」を出す | REQUIREMENTS.md の FR-13、FR-027〜FR-029（U9 の決定）、User Story 6 の 3・4 |
| `/dash/notes/{uid}/delete` | 削除の確認 | FR-016 |

本文の入力は、保存していない本文の簡易表示を持ち、「書く」「並べる」「表示」を切り替える。簡易表示は訪問者のページと同じ `MarkdownBody` で描き、参照先の情報は取ったことのあるものだけを使う（FR-028）。画像は、本文の入力に落とす・貼る・選ぶと `media` に足し、カーソルの位置に印（1 行目が `![代替テキスト](media:<storageKey> "ホバーで出す文")`、2 行目が `*キャプション*`。`storageKey` は `media.storage_key`。主キーは出さない。題の欄と 2 行目は省ける。research.md の R11）を入れる。画像の区画は実績と同じ `src/shared/components/media-section.tsx` で、代表画像をその note の画像から選ぶ。解除すると `site` になる。 <!-- check-ignore: 本文の画像の記法の例 -->

## Server Action

「移らない」の操作は、`refresh()`（`next/cache`）で同じ画面を描き直し、`{ status: 'saved' }` を返す。画面はその結果を受けて知らせ（`src/shared/components/dash-toast.tsx`）を出す。保存していない入力と画面の位置は変わらない。

| 名前 | 入力 | 成功 | 失敗の理由 |
|---|---|---|---|
| `createNote` | 識別子・題・説明文・本文 | 編集の画面へ 303 | オーナーでない／項目の不備（識別子の形・重複、題・本文の長さ） |
| `saveNote` | uid・開いた版の uid・識別子・題・説明文・本文 | 新しい版を足し、同じ画面へ 303（`?saved=1`。送った書きかけを端末から消す合図で、画面が知らせを出した後に URL から外す） | オーナーでない／項目の不備／公開したことのある note の識別子の書き換え／先に保存されていた（`conflict`）／無い・削除した |
| `revertNote` | uid・開いた版の uid・戻す版の uid | 戻す版の中身を新しい版として足し、編集の画面へ 303 | オーナーでない／先に保存されていた／戻す版がその note に無い／無い・削除した |
| `publishNote` | uid | 最も新しい版を公開した版にし、移らない | オーナーでない／題が空（項目で知らせる）／無い・削除した |
| `unpublishNote` | uid | 下書きに戻し、移らない | オーナーでない／無い・削除した |
| `deleteNote` | uid | 削除済みの印を付け、一覧へ 303 | オーナーでない／無い |
| `restoreNote` | uid | 削除済みの印を外し、編集の画面へ 303 | オーナーでない／無い |
| `changeNoteCardImage` | uid・出どころ（`site`・`media`）・`media` のときは画像の key | 移らない | オーナーでない／その note の画像でない／無い・削除した |
| `changeNoteFirstParagraphAsDescription` | uid・本文の最初の段落を説明に使うか（`1`・`0`） | `note.is_first_paragraph_as_description` を書き、移らない。版は足さない | オーナーでない／`1` と `0` のほかの値／無い・削除した |
| `addNoteMedia` | uid・画像のファイル・代表画像にもするか（`asCardImage`） | `media` に足し、移らない。足した画像の key を返し、画面が本文に印を入れる | オーナーでない／JPEG・PNG・WebP・GIF でない／10 MB を超える／無い・削除した |
| `addNoteSyndication` | uid・転載先の URL | 移らない | オーナーでない／http か https でない／既に記録した URL（同じ note か別の note）／無い・削除した |
| `removeNoteSyndication` | uid・転載先の URL | 移らない | オーナーでない／その note の転載先に無い |
| `refetchLinkPreview` | uid・URL だけの段落の URL | その URL の題と画像を取り直して `link_preview` の行を書き換え（持っている行より前に取った中身では書き換えない）、見た目の確認の画面へ 303（`?refetched=1`）。取得の上限と内部のアドレスの拒否は見た目の確認を開いたときと同じ | オーナーでない／最も新しい版の本文に URL だけの段落として無い URL（取りに行かない）／取れなかった（理由は `blocked`・`http`・`network`・`timeout`・`too-many-redirects`。行は残し、そのカードの下に理由を出す）／無い note |

## 検査

- 結合: JWT のない `/dash/notes/*` の GET が 403 で、`no-store` を持つ
- 結合: JWT のない各 Server Action の呼び出しが 403 の結果を返し、D1 の行が変わらない（FR-033、constitution I）
- 結合: 管理画面のリンク・303 の行き先・隠しフィールドに数字だけの識別子が出ない（ADR-0051、`tests/integration/dash-url-without-id.test.ts` に足す）
- E2E: オーナーとして、作成・保存・公開・下書きに戻す・削除・元に戻す・過去の版に戻すができる。キーボードだけで操作できる（constitution V）
- E2E: 2 つのタブで同じ note を開き、後から保存した側が止まり、知らせが出て、入力が残る。続けて 2 回保存した側は 2 回とも保存される（User Story 4 の 3・4）
- E2E: スマートフォンの端末の設定で、作成・保存・公開を終えられる（FR-022・SC-006）
