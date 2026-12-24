# デプロイ

環境ごとのデプロイのされ方と、stg 環境の作り方。

## 環境

| 環境 | URL | デプロイされるとき | Worker | D1 |
| --- | --- | --- | --- | --- |
| 本番 | `work.monelog.me` | `release` の更新 | `web`・`server` | `worklog` |
| stg | `work-stg.monelog.me` | `main` の更新 | `web-stg`・`server-stg` | `worklog-stg` |
| ブランチごとのプレビュー | workers.dev | `release` 以外のブランチの更新 | `web` のプレビュー | なし（API にはつながらない） |
| ローカル | `localhost:3000` | —（`pnpm dev` で起動） | — | ローカルの D1 |

- 本番と stg は、Web をカスタムドメインに、API を `/api/*` のルートに割り当てる
- Access は `/api` にだけ掛ける。Access のアプリは本番（`work`）と stg（`work-stg`）で分かれ、AUD も違う
- デプロイは Workers Builds が行う。stg の設定は `wrangler.jsonc` の `env.stg` にある

## 環境変数

web は、ビルドするときにある `.env*` ファイルの値を Worker のコードに埋め込む（OpenNext の仕様）。Workers Builds ではリポジトリのファイルだけでビルドするため、`.gitignore` で外した `.env*` は入らない。

- シークレットは、ダッシュボードの Worker の Settings → Variables and Secrets（実行時の変数）に入れる。Build の変数には入れない
- シークレットに `NEXT_PUBLIC_` を付けない。付けた値はブラウザ向けの JS に書き込まれる

## マイグレーション

本番・stg とも、デプロイでは流れない。マイグレーションが入ったら、`apps/server` で流す。

- stg（`main` に入ったとき）: `npx wrangler d1 migrations apply worklog-stg --env stg --remote`
- 本番（`release` に入ったとき）: `npx wrangler d1 migrations apply worklog --remote`

## stg 環境の作り方

1. D1 を作り、`database_id` を `apps/server/wrangler.jsonc` の `env.stg` に書く: `npx wrangler d1 create worklog-stg`
2. Zero Trust の Access → アプリケーションに、セルフホスト型のアプリを作る。AUD を `env.stg` の `ACCESS_AUD` に書く
   - 宛先: `work-stg.monelog.me` / パス `api`
   - ポリシー: 「自分だけ」
   - ID プロバイダー: Google
3. 手元から 1 回デプロイする
   1. `apps/server`: `npx wrangler d1 migrations apply worklog-stg --env stg --remote`
   2. `apps/server`: `npx wrangler deploy --env stg`
   3. `apps/web`: `npx opennextjs-cloudflare build && npx opennextjs-cloudflare deploy --env stg`
      - ビルドする前に、`apps/web` の `.env*` に `.env.example` にない値が無いことを確かめる。手元の値が Worker のコードに埋め込まれるため
4. Workers Builds で `server-stg`・`web-stg` をリポジトリにつなぐ

| 項目 | `server-stg` | `web-stg` |
| --- | --- | --- |
| プロダクション ブランチ | `main` | `main` |
| ルート ディレクトリ | `apps/server` | `apps/web` |
| ビルド コマンド | `pnpm run build` | `npx opennextjs-cloudflare build` |
| デプロイ コマンド | `npx wrangler deploy --env stg` | `npx opennextjs-cloudflare deploy --env stg` |
| プレビューブランチのビルド | 切る | 切る |
| ビルド キャッシュ | 入れる | 入れる |

- `env.stg` の `routes` は書き直す。トップレベルから引き継がれ、本番のルートを取りに行くため
- `env.stg` の `vars`・`d1_databases` はトップレベルから引き継がれないため、すべて書く
