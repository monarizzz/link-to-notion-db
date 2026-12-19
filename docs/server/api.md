# API

すべてのエンドポイントに共通する日時・エラーレスポンスの形式と、エンドポイントごとに返すエラー。

## 日時

- リクエストの日時は ISO 8601 形式で指定する
- タイムゾーンが無い日時（例: `2026-10-26T10:00:00`）は日本時間（`+09:00`）として扱う
- レスポンスの日時は UTC の ISO 8601 形式（例: `2026-10-26T01:00:00.000Z`）で返す

## エラーレスポンス

次の形で返す。`fields` は項目名をキーにしたエラーメッセージの配列。

```json
{
  "error": {
    "code": "INVALID_TIME_RANGE",
    "message": "入力内容に誤りがあります",
    "fields": {
      "ended_at": ["終了日時は開始日時より後にしてください"]
    }
  }
}
```

| `code` | ステータス |
| --- | --- |
| `UNAUTHORIZED` | 401 |
| `VALIDATION_ERROR` | 400 |
| `INVALID_TIME_RANGE` | 422 |
| `LABEL_NOT_FOUND` | 404・422 |
| `LABEL_NAME_CONFLICT` | 409 |
| `WORK_RECORD_NOT_FOUND` | 404 |
| `ACTIVE_WORK_NOT_FOUND` | 404 |

- `UNAUTHORIZED` は、`Cf-Access-Jwt-Assertion` が無い・Access の JWT として検証できないときに、すべてのエンドポイントが返す。エンドポイントごとの節では省く
- エンドポイントごとの表は判定する順に並べている。複数に当たるときは上のものを返す

次の 2 つは Hono（`@hono/zod-openapi`・`zValidator`）の標準の挙動に任せている。どちらも上の形ではなく、テキストで返す。

- ボディがあり、`Content-Type` が JSON でない・無い: `Unsupported Media Type` を 415 で返す
- JSON として読めない: `Malformed JSON in request body` を 400 で返す

## 作業記録

### `GET /api/work-records`

| `code` | ステータス | 条件 |
| --- | --- | --- |
| `VALIDATION_ERROR` | 400 | `from`・`to` が無い・2 回以上指定した・0 以上の整数でない・大きすぎる |
| `INVALID_TIME_RANGE` | 422 | `from` が `to` 以降 |

### `POST /api/work-records`

| `code` | ステータス | 条件 |
| --- | --- | --- |
| `VALIDATION_ERROR` | 400 | `started_at`・`ended_at` が無い・日時の形式が不正・型が違う・余分なキーがある |
| `INVALID_TIME_RANGE` | 422 | `started_at` が `ended_at` 以降 |
| `LABEL_NOT_FOUND` | 422 | `label_id` のラベルが無い |

### `PATCH /api/work-records/:id`

| `code` | ステータス | 条件 |
| --- | --- | --- |
| `VALIDATION_ERROR` | 400 | 日時の形式が不正・型が違う・余分なキーがある |
| `WORK_RECORD_NOT_FOUND` | 404 | `id` の作業記録が無い |
| `INVALID_TIME_RANGE` | 422 | 省略した項目を今の値で補ったとき、`started_at` が `ended_at` 以降 |
| `LABEL_NOT_FOUND` | 422 | `label_id` のラベルが無い |

### `DELETE /api/work-records/:id`

| `code` | ステータス | 条件 |
| --- | --- | --- |
| `WORK_RECORD_NOT_FOUND` | 404 | `id` の作業記録が無い |

## ラベル

### `GET /api/labels`

返すエラーは無い。

### `POST /api/labels`

| `code` | ステータス | 条件 |
| --- | --- | --- |
| `VALIDATION_ERROR` | 400 | `name` が無い・空白だけ・`color` が `#rrggbb` 形式でない・型が違う・余分なキーがある |
| `LABEL_NAME_CONFLICT` | 409 | 同じ `name` のラベルがすでにある |

### `DELETE /api/labels/:id`

| `code` | ステータス | 条件 |
| --- | --- | --- |
| `VALIDATION_ERROR` | 400 | `id` が UUID の形式でない |
| `LABEL_NOT_FOUND` | 404 | `id` のラベルが無い |

## 計測中の記録

### `GET /api/active-work`

返すエラーは無い。計測中の記録が無ければ空の配列を返す。

### `POST /api/active-work`

ボディは省略できる。計測中の記録があっても、新しく作る。

| `code` | ステータス | 条件 |
| --- | --- | --- |
| `VALIDATION_ERROR` | 400 | ボディがあり `Content-Type` が JSON でない・型が違う・余分なキーがある |
| `LABEL_NOT_FOUND` | 422 | `label_id` のラベルが無い |

### `DELETE /api/active-work/:id`

| `code` | ステータス | 条件 |
| --- | --- | --- |
| `ACTIVE_WORK_NOT_FOUND` | 404 | `id` の計測中の記録が無い（ほかの画面で記録・破棄済みも含む） |

### `POST /api/active-work/:id/finish`

| `code` | ステータス | 条件 |
| --- | --- | --- |
| `VALIDATION_ERROR` | 400 | `POST /api/work-records` と同じ |
| `INVALID_TIME_RANGE` | 422 | `started_at` が `ended_at` 以降 |
| `LABEL_NOT_FOUND` | 422 | `label_id` のラベルが無い |
| `ACTIVE_WORK_NOT_FOUND` | 404 | `id` の計測中の記録も、同じ `id` の作業記録も無い |

`id` の計測中の記録が無くても、同じ `id` の作業記録があれば（再送やほかの画面で記録済み）、200 でその作業記録を返す。
