---
name: release-pr
description: main の変更を release に反映する PR を、docs/workflow/pull-request.md とテンプレートに沿って作成し、CI の結果を報告する。「リリースに反映する PR」「release を最新にして」と頼まれたときに使う
---

# /release-pr

ルールは [docs/workflow/pull-request.md](../../../docs/workflow/pull-request.md) に従う。ここには手順だけを書く。

## 手順

1. docs/workflow/pull-request.md と `.github/PULL_REQUEST_TEMPLATE.md` を読む
2. `git fetch --prune` し、反映する変更を集める
   - `git log --oneline --merges origin/release..origin/main` で PR 番号と件名を拾う
   - 差分が無ければ止めて報告する
3. 設定の差分を確認する
   - `git diff --stat origin/release origin/main -- '*migrations*' '*wrangler*' '.github/'`
   - 差分があれば中身を読み、影響範囲に書く
4. `gh pr list --base release --head main --state open` で開いているリリース PR を確認する
   - あれば新しく作らず、本文を書き直して `gh pr edit <番号> --body-file <本文ファイル>` で更新する
5. テンプレートの全節を埋めた本文を作る
   - 件名は `chore(web,server) main の変更を release に反映する`
   - 目的・背景は `- main に入った変更を本番に反映する`
   - 修正内容は `web:` / `server:` / `docs:` を頭に付け、末尾に `（#番号）` を書く
   - Dependabot の依存更新と docs の変更は、それぞれ 1 行にまとめる
   - 影響範囲には本番の Web（`work.monelog.me`）と API（`work.monelog.me/api/*`）、マイグレーション・wrangler 設定の変更の有無を書く
   - 動作確認は「マージ後のデプロイ完了を待つ」の次に、一番目立つ変更を本番で確かめる手順を書く
   - レビュー観点は `- 特になし（main でレビュー済みの変更のみ）`。設定の差分があればそれを書く
6. `gh pr create --base release --head main --title "<件名>" --body-file <本文ファイル>` で作成する
7. `gh pr checks <番号> --watch` で CI を待ち、結果を報告する
   - main 宛ての PR で出ていたチェックが出ていなければ、そのことも書く
8. PR の URL を返す。マージはしない
