---
paths:
  - "tests/**"
---

# テストの書き方

1. 準備と操作は `tests/**/support/` の部品を使い、無ければそこに足す。種類だけが違うテストは、種類を引数にした 1 つのテストにする。何を確かめるかはテストの中に書く。
2. テストを足す前に、同じ振る舞いを確かめるテストを E2E（`tests/e2e/`）と結合（`tests/integration/`）の両方で探し、あればそこに足す。
3. E2E を足したら、[ADR-0059](../../docs/decisions/0059-e2e-levels-by-risk.md) の判定 A〜F でレベルを決め、レベル 3 なら `{ tag: '@level3' }` を付ける。

## 出典

- [Software Engineering at Google: Tests and Code Sharing: DRY Versus DAMP](https://abseil.io/resources/swe-book/html/ch12.html#tests_and_code_sharing_dry_versus_damp)
