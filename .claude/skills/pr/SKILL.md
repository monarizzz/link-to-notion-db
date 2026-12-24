---
name: pr
description: 現在のブランチから main 宛て（子の作業なら親ブランチ宛て）の PR を、docs/workflow/pull-request.md とテンプレートに沿って作成する。「PR 作って」と頼まれたときや、Issue の解決で PR を作るときに使う
---

# /pr

ルールは [docs/workflow/pull-request.md](../../../docs/workflow/pull-request.md) に従う。ここには手順だけを書く。

## 手順

1. docs/workflow/pull-request.md と `.github/PULL_REQUEST_TEMPLATE.md` を読む
2. 宛先（`<base>`）を決める
   - 子の作業ブランチなら親ブランチ、それ以外は `main`（[親と子](../../../docs/workflow/pull-request.md#親と子)）
3. 差分とコミット履歴を確認する
   - `git fetch` のうえ `git log --oneline origin/<base>..HEAD` と `git diff origin/<base>...HEAD`
   - 未 push のコミットがあれば `git push -u origin HEAD`
4. 関連 Issue を特定する
   - ブランチ名・コミット本文・会話から探し、`gh issue view <番号>` で内容を確認する
5. テンプレートの全節を埋めた本文を作る
   - 見出しはすべて残し、HTML コメントは消す
   - 差分・コミット・Issue から判断できない節（レビュー観点・動作確認など）は推測で埋めず、作成前にユーザーに確認する
6. `gh pr create --base <base> --title "<件名>" --body-file <本文ファイル>` で作成する
   - 件名の形式は docs/workflow/pull-request.md に従う
7. 関連 Issue に種別ラベル（[対応表](../../../docs/workflow/git-commit-principles.md#種別)）が無ければ `gh issue edit <番号> --add-label <ラベル>` で付ける。子 Issue には付けない
8. 作成した PR の URL を返す

## 既存 PR を更新するとき

1. `gh pr view <番号>` と `gh pr diff <番号>` で今の本文と差分を確認する
2. 変更のあった節だけ書き直し、それ以外の節はそのまま残す
3. `gh pr edit <番号> --title "<件名>" --body-file <本文ファイル>` で更新し、URL を返す
