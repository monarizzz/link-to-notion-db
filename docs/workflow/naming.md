# 命名規則

変数・関数・型・定数の名前の付け方。ファイル名とディレクトリ名は [web/layers.md](../web/layers.md#粒度) に従う。

## 共通

### 大文字・小文字

| 対象                                 | 書き方          | 例                                |
| ------------------------------------ | --------------- | --------------------------------- |
| クラス・型・コンポーネント           | `PascalCase`    | `ActiveWork`、`WorkCard`          |
| 変数・関数                           | `camelCase`     | `workRecords`、`getLabels`        |
| 数値・文字列など、変わらない値の定数 | `CONSTANT_CASE` | `LABEL_HEIGHT`、`DATETIME_FORMAT` |

- スキーマ・ルーター・クライアントなど、オブジェクトの定数は `camelCase` にする（例: `createLabelSchema`、`apiClient`）

### 名前に入れないもの

- 型で分かること（例: `labelsArray` ではなく `labels`）
- 先頭・末尾の `_`

### 真偽値

- `is` / `has` / `can` / `should` で始める（例: `isEditing`、`canCreate`）
- 真偽値でない名前には使わない（例: 編集中の id は `isEditingId` ではなく `editingId`）

## web

### イベントハンドラ

- props の名前は `onX` にする（例: `onStart`）
- コンポーネントの中で定義する関数は `handleX` にする（例: `handleStart`）
