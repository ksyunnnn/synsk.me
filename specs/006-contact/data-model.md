# Data Model: 問い合わせ導線

## 表 `contact_delivery`（migrations/0035）

送信の記録。訪問者が書いた値を持つ列は無い（FR-022）。

| 列 | 中身 | 要件 |
|---|---|---|
| `reference` | 照合 ID。UNIQUE | FR-029 |
| `kind` | `inquiry`（相談）・`feedback`（感想） | FR-031 |
| `source` | 来たページの種類。`direct`・`removed`・`unverified` は、対象のページが無い理由 | FR-020・FR-031 |
| `page_title`・`page_path` | 来たページの、送ったときの題名と経路。秘匿化した実績は秘匿化した題。対象のページが無ければ NULL | FR-031 |
| `status` | `sending`・`sent`・`failed` | FR-031 |
| `failure_reason` | `failed` のときだけ持つ。送信の仕組みのエラーの符号か、`not-configured`・`unknown`。送る前に止めたときは `rate-limited`・`daily-limit`・`sender-unknown`・`bot` | FR-031 |
| `external_id` | 送信の仕組みが返したメールの ID | FR-031 |
| `created_at` | 送ろうとした日時 | FR-031 |

## 状態の移り変わり

送る前に `sending` で行を作り、送った結果で `sent` か `failed` にする。`sending` のまま残った行は、結果を書けなかった送信を表す。

送る前に止めた送信は、`failed` の行を作る。残す数の上限は [plan.md](./plan.md) の Scale/Scope にある。
