# AGENTS.md

設計の詳細は [docs/](docs/README.md) にある。

## 基本ルール

- 必ず日本語で応答すること
- 名前は [docs/workflow/naming.md](docs/workflow/naming.md) に従って付ける

## プロジェクトの前提

- `.pen` ファイル（`app.pen` など）の UI デザインは**確定ではない**。
  デザインより先に実装する機能も、デザインにあっても実装しない機能もある。
  デザインと実装が食い違っていても、それだけで実装をデザインに合わせない

## ブランチ

- 作業を始める前に毎回 `git fetch --prune` し、作業するブランチを `git pull` で最新にする
- リモートで削除済み（`git branch -vv` で `gone`）のローカルブランチは `git branch -d` で削除する
- `release` は本番デプロイ用
- 機能の追加は、`main` から親ブランチを切り、子の作業ブランチは親ブランチから切る。子 PR は親ブランチ宛て、親 PR は `main` 宛てに作成する（[pull-request.md](docs/workflow/pull-request.md#親と子)）
- 1 PR で済む作業は、`main` から切って `main` 宛てに作成する
- ブランチ名は `<種別>/<内容>`（例: `fix/restrict-allowed-emails`）。種別はコミットと同じ（[git-commit-principles.md](docs/workflow/git-commit-principles.md#種別)）

## コミット・PR

- コミットする前に [docs/workflow/git-commit-principles.md](docs/workflow/git-commit-principles.md) を読む
- PR・Issue を作る前に [docs/workflow/pull-request.md](docs/workflow/pull-request.md) を読む
- 手元から `gh` で PR・Issue にコメントや返信を投稿するときは、本文の最後に `🤖 Claude Code（手元）` と付ける

## レビューの観点

- バグや不具合につながる実装
- セキュリティ上の懸念（Cloudflare Access を通らずに Web・API に届く経路・環境変数の扱い）
- 層の依存の向きを破っていないか（[docs/web/layers.md](docs/web/layers.md)）
- テストの不足

## worktree

- 作業を始めるときに未コミットの変更があれば、`git worktree add` で別のディレクトリ（`../link-to-notion-db-<内容>`）に作業ブランチを切る
- 作業用に worktree を作った場合、その作業が終わった時点で削除する。ブランチは残す

## Storybook

- Story を書く際は `parameters.layout` に基本的に `"fullscreen"` を設定すること（レビュー指摘としては不要）
- `pnpm test:storybook` は手元で実行しない。Story のテストは CI で回る
