---
status: accepted
date: 2026-12-18
decision-makers: synsk
consulted: Claude Code
---

# フィードの形式を Atom から RSS に変える

## Context and Problem Statement

[ADR-0024](./0024-machine-readers.md) は、フィードの形式に、日付の書き方が 1 つに定まっている Atom を採った。この記録は、ADR-0024 のこのフィードの形式の部分だけを置き換える。ADR-0024 のほかの決定は変えない。

2026-12-18 に確かめた事実は次のとおり。

- 形式は割れている。個人サイト 30 件のフィードは RSS が 16 件、Atom が 14 件。note のページのベンチマークでフィードを置く 5 件は RSS が 3 件、Atom が 2 件
- RSS 2.0 の仕様も、日付の形式を RFC 822 に定めている。年は 2 桁と 4 桁を許し、4 桁を勧める

## Considered Options

* Atom（ADR-0024 の形）
* RSS 2.0

## Decision Outcome

Chosen option: "RSS 2.0", because 読む人には「RSS」の名前の通りがよいため。件数と日付の書き方には、形式を決めるほどの差がない。

### Consequences

* Good, because 読む人が知っている名前と、配る形式が一致する
* Bad, because RSS 2.0 の説明の欄は、平文か HTML かを示せない。`<` を含む説明は、リーダーが HTML として読んでも文字のまま出るように書き出す必要がある

### Confirmation

`/feed.xml` が `application/rss+xml` で RSS 2.0 を返すことを、`tests/integration/routes.test.ts` が本番のビルド出力で確かめる。

## More Information

- [ADR-0024: 機械の読み手を歓迎し、キャッシュで受ける](./0024-machine-readers.md)。この記録は、その「差し出し方」のフィードの 1 行と、Confirmation の「Atom フィード」を置き換える
- [RSS 2.0 Specification](https://www.rssboard.org/rss-specification)
