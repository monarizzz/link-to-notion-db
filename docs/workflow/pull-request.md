# PR・Issue の書き方

本文は [.github/PULL_REQUEST_TEMPLATE.md](../../.github/PULL_REQUEST_TEMPLATE.md) の節をすべて埋める。

## 件名

- `<種別>(<対象>) <内容>` の形式で、72 文字以内（例: `fix(server) 許可したGoogleアカウントのみログインできるように制限する`）
  - `<種別>` は [コミットと同じ](git-commit-principles.md#種別)
  - `<対象>` は変更する `apps/` 配下のアプリ（`web` / `server`）。両方なら `web,server`、どちらでもなければ `(<対象>)` ごと省く
- Issue の件名も同じ形式にする

## 本文

- 箇条書きで、1 項目に 1 つの変更。各項目は体言止め（例: `- ログイン失敗時のリトライ処理を追加`）
- フォーマット修正・lockfile などの機械的な変更は 1 項目にまとめる
- 差分に無い変更・影響・確認内容を書かない

## Issue のラベル

- 種別に合うラベルを付ける（[対応表](git-commit-principles.md#種別)）

## 親と子

機能の追加は、機能単位の親 Issue・親 PR と、作業単位の子 Issue・子 PR に分ける。

理由:

- 1 Issue = 1 PR で `main` に出すと、Issue が作業の並びになり、どの機能に向かっているのかが見えない。親 Issue に実現したいことを書き、子 Issue をその下に並べて見えるようにする
- 子 PR は小さく保ち、AI にも人にもレビューしやすくする。機能全体は親 PR で追う
- マージコミットで入れると、`git log --first-parent main` で機能の一覧を、子 PR のマージで作業の履歴を追える

- 親 Issue: [parent_template.md](../../.github/ISSUE_TEMPLATE/parent_template.md) で、実現したいことと必要な機能を書く
- 子 Issue: 作業ごとに作り、親 Issue のサブ Issue にする。1 子 Issue = 1 子 PR
- 親 PR: 親ブランチから `main` 宛て。最初の子 PR を親ブランチにマージしてから作る
- 子 PR: 子の作業ブランチから親ブランチ宛て。本文の「関連 Issue」には親 Issue を `Refs #<番号>` で書く
- 子 PR はマージしても子 Issue が閉じない（`Close` が効くのは `main` 宛てだけ）。親 PR の「関連 Issue」に、親 Issue と子 Issue をすべて `Close #<番号>` で書く
- 子 PR は親ブランチに、親 PR は `main` に、どちらもマージコミットで入れる
