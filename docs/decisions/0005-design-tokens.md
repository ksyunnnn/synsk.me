---
status: superseded by ADR-0062
date: 2026-01-27
decision-makers: synsk
---

# Design Tokens

## Context and Problem Statement

synsk.me のリデザインにあたり、視覚言語の基盤となる Design Tokens を定義する必要がある。

PRINCIPLES.md で定めた「余白 over 密度」「息づき over 装飾」「対話 over 展示」を視覚的に体現するため、Colors・Typography・Spacing の各要素について意図的な設計判断を行う。

## Decision Drivers

* [余白 over 密度](../PRINCIPLES.md#1-余白-1)
* [息づき over 装飾](../PRINCIPLES.md#3-息づき)

## Considered Options

* Colors: Warm Gray / Cool Gray
* Typography: Lato + Noto Sans JP
* Typography: BIZ UDGothic

## Decision Outcome

### 1. Colors: モノクロファースト

**Neutral Gray `hsl(0, 0%, x%)` を採用し、モノクロで構造を固める。**

| Token | Light Mode | Dark Mode | Usage |
|-------|------------|-----------|-------|
| `background` | hsl(0, 0%, 100%) | hsl(0, 0%, 3.9%) | ページ背景 |
| `foreground` | hsl(0, 0%, 3.9%) | hsl(0, 0%, 98%) | 本文テキスト |
| `muted` | hsl(0, 0%, 96.1%) | hsl(0, 0%, 14.9%) | 控えめな背景 |
| `muted-foreground` | hsl(0, 0%, 45.1%) | hsl(0, 0%, 63.9%) | 補足テキスト |
| `border` | hsl(0, 0%, 89.8%) | hsl(0, 0%, 14.9%) | 境界線 |

**選択理由**:
- 純粋なグレー = 色が主張しない
- 2026-01-27 時点の globals.css と同一（変更コストゼロ）
- Warm/Cool グレーは「微かな暖かみ/知的さを加えたい」場合の選択肢だが、色が印象を左右しないことを優先


### 2. Typography: 囁くような軽やかさ

**Source Sans 3 + Noto Sans JP、Light 300 をベースとする。**

| 用途 | フォント | 配信 |
|------|----------|------|
| 英語 | Source Sans 3 | Google Fonts |
| 日本語 | Noto Sans JP | Google Fonts |

**選定理由**:
- Source Sans 3 と Noto Sans JP は同系統（Google/Adobe 共同プロジェクト）でウェイトバランスが自然に揃う
- 両フォントとも Light 300 に対応し、「囁くような軽やかさ」を表現可能
- Lato + Noto Sans JP / BIZ UDGothic も検討したが、font-weight: 500 での光学的ウェイト不一致（日本語が太く見える）が発生

**Type Scale**:

| Token | Size | Line Height | Usage |
|-------|------|-------------|-------|
| `heading-1` | 32-36px | 1.3 | ページタイトル |
| `heading-2` | 24-28px | 1.4 | セクション見出し |
| `body` | 18px | 1.8 | 本文 |
| `small` | 14px | 1.6 | 補足テキスト |
| `caption` | 12px | 1.5 | キャプション、ラベル |

**特徴**:
- 本文 18px は標準（16px）より大きめ。「余白 over 密度」を体現
- 行間 1.8 は広め。呼吸感を重視（kbkbkb.co 参考）
- 見出しはサイズ差で区別し、ウェイト差には頼らない

**Letter Spacing / Text Transform**:

| 用途 | letter-spacing | text-transform |
|------|----------------|----------------|
| 本文 | normal | none |
| 見出し | -0.01em | none |
| ラベル/ナビ | 0.08-0.1em | uppercase |

### 3. Spacing: 呼吸するレイアウト

**8px ベースのスケールを採用する。**

| Token | Value | Usage |
|-------|-------|-------|
| `xs` | 8px | インライン要素間、アイコンとテキスト |
| `sm` | 16px | コンポーネント内パディング |
| `md` | 24px | カード内余白、フォーム要素間 |
| `lg` | 48px | セクション間、大きなグループ分け |
| `xl` | 96px | ページセクション間、ヒーロー領域 |

**特徴**:
- 8px ベース（8, 16, 24, 48, 96）で倍数関係を維持
- lg（48px）以上を積極的に使用することで「余白 over 密度」を体現
- Tailwind の spacing scale と互換性あり（2, 4, 6, 12, 24）

### 4. Responsive Breakpoints

| Breakpoint | Value | Device |
|------------|-------|--------|
| `sm` | 480px | Mobile landscape |
| `md` | 768px | Tablet |
| `lg` | 976px | Desktop |
| `xl` | 1440px | Large desktop |

### 5. Icons

[ADR-0004: アイコンシステム](./0004-icon-system.md) を参照。

- UI アイコン: Phosphor Icons
- Platform アイコン: Simple Icons
- フォールバック: Phosphor Icons `Planet`

### Consequences

* Good, because PRINCIPLES.md との一貫性が保たれる
* Good, because 実装時の判断基準が明確になる
* Good, because kbkbkb.co で実証済みのアプローチを採用
* Bad, because Light 300 は一部の環境で細すぎる可能性
* Bad, because モノクロのみでは強調表現に制限がある
* Bad, because アクセントカラーが必要になった場合、後から追加が必要

### Confirmation

判定手段を定めていない。`Confirmation` を規約に加えたのは 2026-08-31 で、この記録より後である。

## Pros and Cons of the Options

### Colors: Warm Gray / Cool Gray

- **Warm Gray**: 微かな暖かみを加える
- **Cool Gray**: 知的・クールな印象

**不採用理由**: 色が印象を左右しないことを優先。Neutral Gray が最も「主張しない」。

### Typography: Lato + Noto Sans JP

- **Pros**: Lato は人気のあるサンセリフ
- **Cons**: font-weight: 500 での光学的ウェイト不一致（日本語が太く見える）

### Typography: BIZ UDGothic

- **Pros**: 可読性が高い日本語フォント
- **Cons**: Source Sans 3 とのペアリングで違和感

## More Information

- kbkbkb.co - 参考サイト
- [Google Fonts: Source Sans 3](https://fonts.google.com/specimen/Source+Sans+3)
- [Google Fonts: Noto Sans JP](https://fonts.google.com/specimen/Noto+Sans+JP)
- [ADR-0004: アイコンシステム](./0004-icon-system.md)
