# ドキュメント

設計と開発の進め方をまとめた場所。作業ルールの要点は [AGENTS.md](../AGENTS.md) にある。

## product/ — プロダクト

- [design-doc.md](product/design-doc.md) … 誰の何をどうするか・背景・ユーザーストーリー・未決定事項
- [scenes.md](product/scenes.md) … 使う場面ごとの気持ちと、画面に出すもの・出さないもの

## web/ — Web（`apps/web`）

- [layers.md](web/layers.md) … 層の責務・依存の向き・ディレクトリの粒度

## server/ — API（`apps/server`）

- [architecture.md](server/architecture.md) … Web・API・DB の全体構成と決定事項
- [database.md](server/database.md) … D1 のテーブル設計
- [openapi.json](server/openapi.json) … 日時の扱いなどの共通の決まりと、エンドポイントごとのリクエスト・レスポンス・返すエラー。ルートの定義（`apps/server/src/*/*.routes.ts`）から `pnpm openapi:server` で書き出す

## desktop/ — Mac アプリ

- [requirements.md](desktop/requirements.md) … 役割・使う macOS の機能・配布・未決定事項

## legacy/ — 移行前の記録

- [notion-db.md](legacy/notion-db.md) … 移行前に使っていた Notion DB のプロパティとアプリ側の型の対応

## workflow/ — 開発の進め方

- [git-commit-principles.md](workflow/git-commit-principles.md) … コミットの分け方・並べる順序・メッセージ
- [pull-request.md](workflow/pull-request.md) … PR・Issue の件名と本文の書き方
- [ci.md](workflow/ci.md) … CI のワークフローと動く条件・やること
- [deploy.md](workflow/deploy.md) … 環境ごとのデプロイ・マイグレーション・stg 環境の作り方
- [naming.md](workflow/naming.md) … 変数・関数・型・定数の名前の付け方
