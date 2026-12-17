---
name: start
description: 最新の main（子の作業なら親ブランチ）から作業ブランチを切り、リモートで削除済みのローカルブランチを片付ける。作業を始めるとき、Issue に取りかかるときに使う。使い方 /start <種別>/<内容> [親ブランチ]
---

# /start

ルールは [AGENTS.md](../../../AGENTS.md) の「ブランチ」節に従う。ここには手順だけを書く。

## 手順

1. `git status --short` で未コミットの変更を確認する
   - 変更があれば、手順 2・4・5 のあと、手順 3・6 の代わりに `git worktree add ../link-to-notion-db-<内容> -b <ブランチ名> origin/<起点のブランチ>` で worktree に切る。以降の作業はその worktree で行う
2. `git fetch --prune` する
3. 起点のブランチ（親ブランチの指定があればそれ、無ければ `main`）に `git switch` して `git pull` する
   - 子 Issue に取りかかるときは、親 Issue の親ブランチを起点にする
   - 親ブランチがまだ無ければ、`main` から親ブランチ（`<種別>/<機能>`）を切り、次を行う
     - `git commit --allow-empty -m "<種別> <機能> の作業を始める"` で空コミットを積み、`git push -u origin HEAD` する
     - `/pr` の手順で、親 Issue を閉じる親 PR を `main` 宛てにドラフト（`--draft`）で作る
4. `git branch -vv` で `gone` のブランチを探し、`git branch -d` で削除する
   - `-d` で消せない（マージされていない）ものは消さずに報告する
5. ブランチ名を決める
   - 引数があればそれを使う。無ければ Issue や会話から `<種別>/<内容>` を考え、ユーザーに確認する
   - 種別は [git-commit-principles.md](../../../docs/workflow/git-commit-principles.md#種別) の表から選ぶ
6. `git switch -c <ブランチ名>` で切り、ブランチ名と削除したブランチを返す
