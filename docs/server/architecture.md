# バックエンド構成

Hono の API と D1 によるバックエンドの構成。

## 背景

- Next.js はフレームワークが代わりに処理する部分が大きい。Route Handler が API の定義だと意識せず、「この場所にファイルを置けば動く」という理解のまま実装できてしまっていた
- FE と BE をアプリとして分ければ、実装のたびに概念を理解する必要が出る
- 学びたいこと
  - 通信: 画面や機能ごとにどんな通信が起き、データがどこにあり、どのファイル同士がやり取りしているか
  - DB: アプリからの呼び出し方、マイグレーションの管理、整合性、どこで DB を触るか

## 目的

1. Notion への依存をやめ、DB 設計から見直す
2. 将来的に Web 以外（モバイル・デスクトップ・CLI）を主なクライアントにする。Next.js の Route Handler でも実現はできる
3. Next.js では曖昧だった FE と BE の境界を、分けて作ることで理解する。今後 Next.js は FE の責務だけを持つ

## 使用想定

- 利用者は自分 1 人
- ログインしないと閲覧できない

## 全体構成

```
[Web: Next.js / Workers]  [Mac アプリ: Swift（将来）]
   ブラウザから呼ぶ            │
   型: Hono RPC              型: openapi.json
          │                        │
          └── Cloudflare Access ───┘
                       │
          [API: Hono / Cloudflare Workers]
                       │
                 [DB: D1（SQLite）]
```

## 決定事項

| 項目 | 決定 | 理由 |
| --- | --- | --- |
| 移行の進め方 | API と新しい DB を同時に作り、Web の接続先を一度に切り替える | 短期間で Notion をやめるため、Notion につなぐ仮の API を作るコストが見合わない |
| API | Hono | インターンで触って興味を持った。TypeScript のまま書けるので、言語ではなく BE の設計の学習に集中できる |
| API 定義 | 値の検証は Zod（`zValidator`）で行う。Swift のクライアントを作るときに `@hono/zod-openapi` を導入し、`openapi.json` を出力する | Swift のクライアントの生成には OpenAPI が要る。`OpenAPIHono` も `hc` で呼べるので、Web を書き直さずに両立できる |
| Web からの呼び出し | ブラウザから Hono RPC（`hc<AppType>()`）で `/api/*` を呼ぶ。Web と API は同じオリジン（`work.monelog.me`）に置く | 認証を API に集めるため、Web のサーバー側を経由しない。Web で RPC、Swift で OpenAPI を使い、両方を比べる |
| リポジトリ | モノレポ | Web から API の型（`AppType`）を import でき、`openapi.json` も 1 か所に置いて Swift から読める |
| API のデプロイ先 | Cloudflare Workers | 無料枠に収まる。Docker（コンテナの運用）の学習は今回のスコープ外 |
| Web のデプロイ先 | Cloudflare Workers（OpenNext） | API と同じドメインに置ける。将来は Next.js から React への移行も考えている |
| DB | D1 | 無料。Supabase は無料プランだと 1 週間使わないとプロジェクトが停止する |
| ORM | 使わず SQL を直接書く。必要になったら Drizzle を検討する | SQL とマイグレーションを自分で書いて理解するため |
| 認証 | Cloudflare Access（Google ログイン・許可したメールアドレスのみ）を API（`work.monelog.me/api/*`）にだけ掛ける。Hono は Access の JWT（`Cf-Access-Jwt-Assertion`）を検証し、Access を通ってきたかを確かめる。アプリ側にはログイン処理を持たない | Web 以外のクライアントからも使うため、画面ではなく API で守る。ログイン処理は自前で持たない |
| 作成系 API の再送 | 記録の ID（UUID）はクライアントが作って送り、再送でも同じ ID を使う。返し方は[重複したリクエストの扱い](#重複したリクエストの扱い) | 計測の終了（`POST /api/active-work/{id}/finish`）と同じ形にそろう。オフラインで始めた計測も、API に届く前から ID で扱える。`Idempotency-Key` ヘッダーは、キーと結果を保存するテーブルが要るため使わない |
| 既存のデータ | Notion に残し、必要に応じて D1 へ移す | |
| 公開の方法 | README のスクリーンショット・GIF と、公開した Storybook | 本物のデータを公開しない |

## 重複したリクエストの扱い

対象は `POST /api/work-records`・`POST /api/active-work`・`POST /api/labels`。

| 届いたもの | 返し方 |
| --- | --- |
| 新しい ID | 作って 201 |
| 同じ ID（再送） | 作らず、すでにある記録を 200。中身が違っていても上書きしない |
| ID は違うがラベル名が同じ | 409 `LABEL_NAME_CONFLICT` |

- ラベルは ID、名前の順に判定する
- ほぼ同時に届いても 500 にしないよう、重複は DB の制約で判定する
- 計測の開始は、同じ ID の作業記録があれば終了済みなので、計測中の記録を作らない
- 作業記録は、200 で返った記録が送った内容と違えば、クライアントが `PATCH /api/work-records/{id}` で直す。失敗と表示されたあとに内容を直して送り直しても、直した内容を失わないため
- 記録を削除したあとに再送が届くと、作り直される。利用者が 1 人なので許容する

## ディレクトリ構成

```
apps/web          … Next.js
apps/server       … Hono（API・認証など、サーバー側の処理）
packages/openapi  … openapi.json（API から出力し、Swift のクライアントはここから型を生成する）
```

- `packages/openapi` は Swift のクライアントを作るときに追加する

- Mac アプリは作るときに `apps/` へ追加する
- `apps/` の各アプリは自分の `package.json`・`tsconfig.json` を持つ
- ESLint の設定はルートに 1 つ置き、`apps/` ごとに適用するルールを分ける

## 未決定

- API の中の層の構成
- API 設計（URL・ページネーション）
- テストと CI
- 認証まわりの改善（Swift での対応）
- デモ環境（Wrangler の `[env.demo]` で、別の Worker と D1 を立てる案）
