# API

すべてのエンドポイントに共通する日時・エラーレスポンスの形式。

エンドポイントごとのリクエスト・レスポンスと、返すエラーの条件は [openapi.json](openapi.json) にある。ルートの定義（`apps/server/src/*/*.routes.ts`）から `pnpm openapi:server` で書き出す。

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

- `UNAUTHORIZED` は、`Cf-Access-Jwt-Assertion` が無い・Access の JWT として検証できないときに、すべてのエンドポイントが返す
- 複数のエラーに当たるときに先に返すものは、`openapi.json` の各エンドポイントの `description` に書いている

次の 2 つは Hono（`@hono/zod-openapi`・`zValidator`）の標準の挙動に任せている。どちらも上の形ではなく、テキストで返す。

- ボディがあり、`Content-Type` が JSON でない・無い: `Unsupported Media Type` を 415 で返す
- JSON として読めない: `Malformed JSON in request body` を 400 で返す

