---
version: alpha
name: synsk.me
description: ピントの合い方で奥行きを出す、紙と質感のポートフォリオのデザインシステム。
colors:
  arch-light: "#EFEDEA"
  lit-wall: "#DCD9D5"
  wall-shadow: "#23201F"
  beam-brown: "#584A44"
  grey-line: "#92887D"
  vermilion: "#B34C43"
  deep-red: "#612824"
  primary: "{colors.vermilion}"
  surface: "{colors.arch-light}"
  surface-secondary: "{colors.lit-wall}"
  text: "{colors.wall-shadow}"
  text-secondary: "{colors.beam-brown}"
  separator: "{colors.grey-line}"
  focus: "{colors.vermilion}"
  accent: "{colors.vermilion}"
  on-accent: "{colors.arch-light}"
  danger: "{colors.deep-red}"
  on-danger: "{colors.arch-light}"
typography:
  headline-lg:
    fontFamily: Noto Sans JP
    fontSize: 1.5rem
    fontWeight: 300
    lineHeight: 1.6
    letterSpacing: 0.04em
  headline-md:
    fontFamily: Noto Sans JP
    fontSize: 1.5rem
    fontWeight: 300
    lineHeight: 1.4
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Noto Sans JP
    fontSize: 1.25rem
    fontWeight: 300
    lineHeight: 1.4
  body-md:
    fontFamily: Noto Sans JP
    fontSize: 1.125rem
    fontWeight: 300
    lineHeight: 1.8
  body-md-quote:
    fontFamily: Noto Sans JP
    fontSize: 1.125rem
    fontWeight: 300
    lineHeight: 1.8
  body-sm:
    fontFamily: Noto Sans JP
    fontSize: 0.8125rem
    fontWeight: 300
    lineHeight: 1.8
  label-lg:
    fontFamily: Source Sans 3, Noto Sans JP
    fontSize: 1.25rem
    fontWeight: 300
    lineHeight: 1.4
    letterSpacing: 0.06em
  label-md:
    fontFamily: Source Sans 3, Noto Sans JP
    fontSize: 0.75rem
    fontWeight: 300
    lineHeight: 1.5
    letterSpacing: 0.08em
  label-sm:
    fontFamily: Source Sans 3, Noto Sans JP
    fontSize: 0.75rem
    fontWeight: 300
    lineHeight: 1.5
    letterSpacing: 0.06em
  label-md-site:
    fontFamily: Shippori Mincho
    fontSize: 0.75rem
    fontWeight: 400
  body-sm-mincho:
    fontFamily: Noto Serif JP
    fontSize: 0.8125rem
    fontWeight: 600
    lineHeight: 1.9
  body-xs-mincho:
    fontFamily: Noto Serif JP
    fontSize: 0.6875rem
    fontWeight: 400
    lineHeight: 1.9
  sm:
    headline-lg:
      fontFamily: Noto Sans JP
      fontSize: 1.25rem
      fontWeight: 300
      lineHeight: 1.6
      letterSpacing: 0.04em
    body-md:
      fontFamily: Noto Sans JP
      fontSize: 1rem
      fontWeight: 300
      lineHeight: 1.9
rounded:
  paper: 0.0625rem
spacing:
  margin: 28px
  gutter: 24px
  inset: 1rem
  measure: 36em
  stack-sm: 0.5rem
  stack-md: 1.5rem
  stack-lg: 6rem
  sm:
    sheet: 474px
  md:
    breakpoint: 744px
    sheet: 723px
  lg:
    breakpoint: 976px
motion:
  focus-out:
    duration: 600ms
    delay: 0ms
    timingFunction: ease-out
  focus-shift:
    duration: 600ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0.7, 0.2, 1)
  focus-return:
    duration: 500ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0.7, 0.2, 1)
  reflow:
    duration: 300ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0.7, 0.2, 1)
  breathe:
    duration: 1800ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0.7, 0.2, 1)
components:
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.paper}"
  card-dark:
    backgroundColor: "{colors.text}"
    textColor: "{colors.surface}"
    rounded: "{rounded.paper}"
    padding: "{spacing.inset}"
  link-card:
    backgroundColor: "{colors.surface-secondary}"
    textColor: "{colors.text}"
    rounded: "{rounded.paper}"
    padding: "{spacing.inset}"
  link-nav:
    textColor: "{colors.text-secondary}"
    typography: "{typography.label-md}"
  link-nav-hover:
    textColor: "{colors.text}"
  button-primary:
    backgroundColor: "{colors.surface-secondary}"
    textColor: "{colors.text-secondary}"
    rounded: "{rounded.paper}"
    padding: "{spacing.inset}"
  button-primary-ready:
    backgroundColor: "{colors.text}"
    textColor: "{colors.surface}"
  button-primary-hover:
    backgroundColor: "#CDCAC6"
  button-primary-ready-hover:
    backgroundColor: "#3B3937"
  button-secondary:
    backgroundColor: "{colors.surface-secondary}"
    textColor: "{colors.text}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.paper}"
    height: 44px
  button-secondary-hover:
    backgroundColor: "#CDCAC6"
  button-quiet:
    textColor: "{colors.text-secondary}"
    typography: "{typography.label-sm}"
  button-quiet-hover:
    textColor: "{colors.text}"
  input-field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.paper}"
  link-call:
    textColor: "{colors.accent}"
  error-text:
    textColor: "{colors.danger}"
  menu:
    backgroundColor: "{colors.surface-secondary}"
    textColor: "{colors.text-secondary}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.paper}"
---

## Overview

synsk.me は、小橋俊介のポートフォリオであり、共創の入り口。課題を抱える人、これから何かを始める人に向けて開く。実績を見せる場ではなく、一緒に何ができるかを探る入り口として作る。

訪れた人に感じてほしいのは、有機的な息づきのある空間にいるときの感覚。ワクワクして創造性が刺激され、何か始めたくなる。それでいて、その場が自分の延長のように感じられ、どことなく落ち着く感覚。落ち着きは場所の静けさではなく、自分とのつながりの感じやすさから来る。

このサイトは、訪れた人が作り手を気軽に誘えるようにする。完璧な専門家像を演じない。派手さで気を引かない。

見た目は、素材と質感を重視する。沈む・擦れ・没入感による無骨さと、シンプルな力強さを持たせる。

synsk.me を場所にたとえると、街の外れにある、何十年も使われ、役目を終えた工場や倉庫を、アトリエ兼展示の場にした空間。天井が高く、梁が見える。建物の古さや傷みには手を入れず、そのまま残している。作品は、ただ並ぶのではなく、建物の呼吸を感じられるように置かれている。道具や家具は、決まった場所に無造作に置いてある。奥にはテーブルと、それを囲む 2 つのソファがあり、作り手はそこで作業している。誰かが来ると、ソファに座って話す。ガレージで何かが始まるときのような場所。

何かを視るとき、ピントを外したときのぼやけた視界は、二面的に取れる。何も視えないとも言えるし、ぼやけた何かが視えているとも言える。ここでは、あえてピントを外し、ぼやけた視界を二面的に視ることを unfocus と呼ぶ。

視る人には、ぼやけた視界との付き合い方が 2 つある。1 つは、ピントを合わせること。技法や理論のように、再現できる形にして楽しむ。もう 1 つは、そのまま受け入れて楽しむこと。印象やインスピレーションのまま受け取る。見た目では、この両方を表現できるようにする。

決まりがない場面では、次の原則で判断する。原則どうしがぶつかったら、番号の小さいほうを優先する。

1. 余白 over 密度
2. 緩急 over 息づき
3. 息づき over 装飾
4. 対話 over 展示
5. たどり着きたい情報 over 演出

## Colors

天井の高い建物に、高い窓から入る白い光を地にする。文字は、梁と壁の影の色で刷る。差し色は朱を 1 つだけ置き、作り手に声をかける所の印にする。

- **窓の光 (arch-light, #EFEDEA):** `surface` が参照するページの地。カードの紙も同じ色にし、ページ全体を同じ光で続ける。`on-accent`・`on-danger` も参照し、色の面の上の文字に使う。
- **光の当たる壁 (lit-wall, #DCD9D5):** `surface-secondary` が参照する、地より一段沈んだ面。画像の下地、文字だけのカードの面、地に押した名前や年号に使う。地との差は小さく保ち、強い面にしない。
- **壁の影 (wall-shadow, #23201F):** `text` が参照する。題と本文の文字に使う。暗いカードの面や、ページの端を越えた所の下地にも使う。
- **梁の茶 (beam-brown, #584A44):** `text-secondary` が参照する。分類・日付・補足と、移動のリンクの文字に使う。透明度で薄くしない。
- **灰の線 (grey-line, #92887D):** `separator` が参照する。区切りの線・罫・下線に使う。
- **朱 (vermilion, #B34C43):** `primary`・`accent`・`focus` が参照する、ただ 1 つの差し色。フォーカスの輪と、作り手へ声をかける誘いのリンクに使う。面として広げず、主の操作の面、文字の題、飾りには使わない。
- **暗い赤 (deep-red, #612824):** `danger` が参照する。入力の誤りを示す文字に使う。

## Typography

文字は、役目を終えた倉庫を使ったアトリエに残る、使い込まれた道具の文字にする。新しく磨かれた文字ではない。飾りの少ない骨格で、紙に押した・刷ったように見える字を選ぶ。整いすぎた企業向けの書体や、目立たせるための表示用の書体は使わない。

文字は 2 つの側の対比で組む。

- **沈む側：** 沈む・擦れ・没入感による無骨さと、シンプルな力強さ。特に沈む。字は地に沈み、声を張らない。詰めずに、語りかける調子で組む。
- **息づく側：** シンプルさへの対比として、明朝を置く。建物の呼吸、決まった場所に置かれた無造作のように、静かな面の中に息づきを持ち込む。

文字には、読む文字と、像として見る文字がある。読む文字は、ピントを合わせて読めるように組む。像として見る文字（年号、名前の空押し）は、地に押した形として置き、印象のまま受け取れるようにする。

主役を大きさで主張させない。詳細ページの題は、本文の見出しより大きくせず、まわりの広い空白で際立たせる。

- **全体 (Noto Sans JP, Light 300):** 沈む側。題・本文・補足の和文に使う。
- **英字 (Source Sans 3):** 沈む側。日付などの補足、移動のリンク（ABOUT・CONTACT）、名前の空押し、年号の英字に使う。補足の行の和文は Noto Sans JP で出す。
- **アクティビティの一覧 (Noto Serif JP):** 息づく側。直近のアクティビティの一覧だけに使い、アクティビティの一覧だけ別の声にする。
- **サイト名 (Shippori Mincho, 400):** 息づく側。「synsk.me」の字だけに使う。

文字の大きさは rem で書く。訪れた人がブラウザの文字を大きくしたら、一緒に大きくするため。

段の使い所は次のとおり。大きさは 744px (`md`) を境に 1 回だけ変え、それより狭い画面の値を `sm` に置く。`sm` に無い段は、どの幅でも同じ大きさにする。

- `headline-lg`：詳細ページの題（h1）。詰めずに字間を空ける。狭い画面 (`sm.headline-lg`) では、本文の見出しより小さくする
- `headline-md`：見出し（h2）。本文に書いた h1 も同じ見た目にする
- `headline-sm`：見出し（h3）。h4 は本文と同じ大きさ、h5・h6 はそれより小さくし、太さと `text-secondary` の色で本文と分ける
- `body-md`：本文。note のように長く読む文章は、狭い画面では `sm.body-md` にする。1 行に入る字を増やし、行間を広げて読みやすくするため
- `body-md-quote`：引用。大きさと行間は、まわりの本文にそろえる
- `body-sm`：題に添える一言、注、書き手の紹介
- `label-lg`：狭い画面の移動のリンク。指で押しやすい大きさにする
- `label-md`：移動のリンク
- `label-sm`：日付などの補足、画像のキャプション、パンくず
- `label-md-site`：サイト名
- `body-sm-mincho`・`body-xs-mincho`：アクティビティの一覧の題と、その前後の言葉

詳細ページの中の `body-sm` と `label-sm` は、どの幅でも行間を `sm.body-md` と同じにする。画像のキャプションの行間は `body-sm` と同じにする。

コードは、端末が持つ等幅の書体 (`ui-monospace`) で、まわりの文字の 0.85 倍にする。読み込む書体を増やさない。

## Layout

値は基準であり、制約ではない。ふだんは揃え、表現として意図があるときは外す。揃っているから、外した所が意図だと分かる。

### どの画面にも通じること

- **画面の幅：** 744px から (`md`) と 976px から (`lg`) で組み方を変える (各グループの `breakpoint`)。それより狭い画面が `sm`。
- **サイト名とナビ：** 中身の外に置く。976px から (`lg`) は両脇、それより狭い画面では左上と右下の対角に置く。中身の端とは揃えない。

### 詳細ページ

読む幅を 1 列に絞って真ん中に置く。本文の後は大きく間を空けて、次の行き先を並べる。

### 余白

文字に付く余白 (`inset`・`stack-*`) は rem で書き、文字と一緒に広げる。画面に対する寸法 (`margin`・`gutter`・`sheet`・`breakpoint`) は px で書き、文字の大きさでは変えない。

余白の使い所は次のとおり。

- `margin`：画面の左右に必ず残す余白
- `gutter`：カードどうしの間
- `inset`：面の内側の余白。面の広さや、文字の大きさに合わせて外してよい。横長の帯は、左右を `inset` にし、上下をそれより詰める
- `measure`：詳細ページの本文の幅。本文の字の大きさを基準にし、1 行を 40 字より短くする
- `stack-sm`：題と要約のような、ひと組の中の間
- `stack-md`：組と組の間、フォームの欄と欄の間
- `stack-lg`：話題が変わる所の間。トップの一覧の前後、詳細ページの本文の後

### トップ

トップは読むページではなく、表現の場である。カードを 1 枚の紙面に組むこの並べ方は、トップの表現なので、ほかの画面の型にしない。トップの中では、意図があれば外してよい。

トップのカードの組は、決まった大きさの 1 枚の紙面として、画面の真ん中に置く。広い画面でも引き伸ばさず、残りは余白にする。

- **列：** 744px からは 3 列、それより狭い画面は 2 列。紙面の幅 (`sheet`) は、225px のカードと `gutter` を並べた幅。カードは高さを揃えず、決まった場所に無造作に置いたように積む。
- **縮め方：** 紙面が収まらない画面では、並べ替えず、組み方を保って全体を縮める。文字は、読める大きさより小さくしない。
- **始まり：** 狭い画面では、カードの前に余白を大きく取る。

## Elevation & Depth

奥行きは、影や重なりではなく、ピントの合い方で出す。何かをじっと見ているとき、見ている所ははっきりし、視界の端はぼやけている。その見え方を、画面に置く。

- **視界：** ぼけるのは物ではなく視界。カードや画像を個別にぼかさず、画面全体に 1 枚のぼけを重ねて、見ている所だけをはっきりさせる。ぼけは視界と、サイト名の後ろのような重要な所に絞り、リンクやボタンを指したときの返事には使わない。
- **面：** 紙は地の上に置くだけにし、影で浮かせない。地との差は、明るさとざらつきで出す。
- **空押し：** 名前は、紙に押した凹みとして、明るい縁と暗い縁で出す。沈ませるために使い、浮かせるためには使わない。
- **サイト名とナビ：** 視界のぼけの手前に置く。どこを見ていても、読めて押せるようにする。

## Shapes

角は、切った紙の角にする。紙の角は完璧な直角ではないので、かすかに丸める (`paper`)。丸いと気づくほどには丸めず、最も細い線と同じくらいの存在感に留める。カードや画像のような、紙に見立てた面に使う。

## Motion

動きは、目のピントが合うとき、外れるときの動きにする。窓が開くようにではなく、遠くを見ていた目が手元の紙に合うように移る。

### どの動きにも通じること

- 動き出しは速く、静かに止まる。跳ねさせない。
- 1 つの操作で動くものは、ばらばらに動かさず、1 つの動きに見せる。
- 指したことへの返事は、指している間だけ続け、離すと元に戻す。
- 目で追う先は、ぼかさない。
- ピントの動きは、一度に 1 つだけにする。
- 読んでいる最中の文字は動かさず、繰り返し続ける動きも置かない。
- 動きを減らす設定 (`prefers-reduced-motion`) を尊重する。動きはなくし、ぼけは残す。

### 動きの種類

- **ピントが外れる (`focus-out`)：** はっきりした視界から、端のピントが外れていく。中央ははっきりしたままにする。
- **ピントが移る (`focus-shift`)：** 選んだものへ、目が移る。ページを開くとき、ものを指すときに使う。
- **ピントが戻る (`focus-return`)：** 移ったピントが、元の所へ戻る。ページを閉じるとき、指したものから離すときに使う。後から届いた文にピントが合うときにも使う。移るときより短くする。
- **並び直す (`reflow`)：** ものは消えて現れるのではなく、前の場所から新しい場所へ移る。ぼけの形も一緒に移る。
- **息づく (`breathe`)：** 紙面がわずかに膨らみ、ゆっくり戻る。操作への返事ではないので、どの動きより長くする。
- **景色が流れる：** スクロールの間だけ、端のぼけがわずかに強まる。

## Voice & Content Strategy

言葉は、奥のソファで作業していた作り手が、訪れた人に顔を上げて話す声にする。受付の案内や規約の文ではない。作り手は完璧な専門家像を演じないので、言葉も構えず、相手が気軽に声をかけ返せる距離に置く。

- **調子：** 話しかける声のまま書く。言い切って押しつけず、相手に選ぶ余地を残す。声を張って気を引かない。
- **文体：** です・ます で書き、短い文で区切る。言い切らない話し言葉の終わり（「〜かも。」）も使ってよい。
- **用字：** 文は和文で書く。英字の語は大文字で組み、サイトの中でそろえる。固有の名前と入力の例は、元の綴りのまま書く。和文と英字・数字のあいだは空ける（「3 営業日」「Twitter の DM」）。
- **用語：** 同じ物は、どのページでも同じ言葉で呼び、ほかの言葉に言い換えない（訪れた人が作り手へ送るものは、どこでも「問い合わせ」）。丁寧に言うときは「お」を付けてよい。
- **操作の言葉：** 起きることを短い動詞で言う（「送る」「直す」「コピー」）。進んでいる間は「〜しています」、終わったら「〜しました」と、形を変えずに言葉で示す。
- **入力の欄：** 欄の名前は名前だけにし、補足を足さない。書き方は、説明を読ませず、プレースホルダーの例で見せる。
- **誤りと失敗：** 誤りは相手のせいにせず、足りないことだけを言う。失敗は「〜できませんでした。」と言い、次にできること（もう一度、DM）を添える。書いたものは残す。
- **数と日付：** 日付は `2026-12-22` の形で書く。

## Components

この節は、デザインとして承認した公開ページ（トップ・note・問い合わせ・プライバシー）から書いた。サイト全体を通して確かめてはいないので、足りない部品や状態がありうる。決まりがない場面は、Overview の原則で判断する。

部品は、地の上に置いた紙として作る。影も枠も持たせず、面の差は明るさで出す。押せる物の返事は、色を 1 段濃くすることと、言葉で示す。

### カードと面

- **カード (`card`)：** トップの紙。地はページと同じ `surface` にする。暗いカード (`card-dark`) は `text` の面にする。
- **リンクカード (`link-card`)：** 本文の中で外のページを指す、`surface-secondary` に沈めた面。題名を主にし、行き先のドメイン名と画像を添える。題名が無ければ URL を示す。
- **サイト内の引用 (`site-quote`)：** 本文の中に、サイトの別の区画を切り取って映す。四隅だけに `separator` の 1px のかぎ線（長さ 18px）を置き、書き写した引用の左の線とも、リンクカードの面とも見分けられるようにする。中身は引用元の見た目のまま出し、最後に引用元へのリンクを `label-sm` で置く。引用元がどのページでも、同じ印にする。
- **メニュー (`menu`)：** `surface-secondary` の面に、項目を `body-sm` で並べる。

### リンクとボタン

- **移動のリンク (`link-nav`)・控えめな操作 (`button-quiet`)：** `text-secondary` で置き、指すと `text` に濃くなる。面を持たない。
- **文中のリンク：** `separator` の 1px の下線を引き、指すと下線が文字の色になる。
- **前後の実績・note へのリンク：** 上に `separator` の短い線を置き、指すと線が文字の色になり、内側へ伸びる。
- **呼びかけのリンク (`link-call`)：** 作り手へ声をかける誘いだけを、`accent` の文字にする。
- **主の操作 (`button-primary`)：** 大きな紙の面。押せないうちは `surface-secondary` に沈め、押せるようになると `text` の面に変える (`button-primary-ready`)。指すと、紙の色が 1 段濃くなる (`button-primary-hover`)。`text` の面はそれより濃くできないので、1 段明るくする (`button-primary-ready-hover`)。問い合わせの「送る」では、指すかキーボードで選ぶと、書いたものを見渡せるよう、視界のピントをフォーム全体に広げる。
- **副の操作 (`button-secondary`)：** 進んでほしい道を、静かに示す。`surface-secondary` に沈めた紙に `text` の文字を置き、地のままの文字より見つけやすく、主の操作よりは控えめにする。指すと、紙の色が 1 段濃くなる (`button-secondary-hover`)。移動にも操作にも使う。

### 入力の欄

- **欄 (`input-field`)：** 枠の無い紙。紙のどこを押しても書ける。欄の名前は `label-sm`、プレースホルダーは `text-secondary`。
- **誤り (`error-text`)：** 欄の下に `danger` の文字で出す。紙の色は変えない。

### 状態

- **フォーカス：** どの部品にも `focus` の 2px の輪を付ける。紙の欄は、紙ごと囲む。キーボードで操作しているとき、フォーカスの位置を目で確かめられるようにする（WCAG 2.2 SC 2.4.7）。
- **キーボード：** すべての操作を、キーボードで行えるようにする（WCAG 2.2 SC 2.1.1）。
- **選んでいる・今いる所：** `text` に濃くする。
- **送っている・押した後：** 形は変えず、言葉で示す。合図は、かすかに、しかしはっきり分かる動きで示す。
- **読み込み：** 読み込みの後に、要素の位置をずらさない。
- **一部が取れなかったとき：** 取れた部分を出し、欠けたことを示す。

### アイコン

Phosphor の SVG を、文字と同じ色で使う。太さは regular にする。文の中に置くときは文字と同じ大きさにする。↗ や × のような文字の記号を、アイコンの代わりに使わない。端末によって絵文字として出ることがある。

取得元（GitHub・Zenn・Spotify など）のアイコンは、各サービスの Simple Icons の形を使い、無いものは Phosphor の形で出す。部品：`@src/features/activity/components/source-icon.tsx`

## Do's and Don'ts

- **Don't** 影で浮かせない。面の差は、明るさとざらつきで出す。
- **Don't** カードや画像を個別にぼかさない。ぼけるのは視界である。
- **Don't** 朱を面に広げない。文字の題や飾りにも使わない。
- **Don't** 広い画面で紙面を引き伸ばさない。残りは余白にする。
- **Don't** 跳ねさせない。読んでいる最中の文字は動かさない。
- **Don't** 作り手を完璧な専門家に見せる言葉や飾りを置かない。
- **Do** 声をかける所は、読んでいたことの延長に置く。分かれ道にしない。
- **Do** 404 は遊んでよい場所にする。動き（跳ねる）と言葉（方言・絵文字）は、ほかの決まりから外れてよい。
- **Do** note の拍手と、その返事は遊んでよい場所にする。1920〜30 年代の白黒アニメーションのように、コマ送りで跳ねさせ、描き文字で音と言葉を出してよい。返事は拍手より控えめにし、1 度だけ出す。
- **Do** トップのカードの文字は、紙面の一部として固定の大きさで組んでよい。
