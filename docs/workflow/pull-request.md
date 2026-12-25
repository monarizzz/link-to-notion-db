# PR・Issue の書き方

本文は [.github/PULL_REQUEST_TEMPLATE.md](../../.github/PULL_REQUEST_TEMPLATE.md) の節をすべて埋める。

## 件名

- `<種別>(<対象>) <内容>` の形式で、72 文字以内（例: `fix(server) 許可したGoogleアカウントのみログインできるように制限する`）
  - `<種別>` は [コミットと同じ](git-commit-principles.md#種別)
  - `<対象>` は変更する `apps/` 配下のアプリ（`web` / `server`）か、デザインファイル（`design`）。複数なら `web,server` のようにつなぎ、どれでもなければ `(<対象>)` ごと省く
  - 親 Issue・親 PR は `(<対象>)` ごと省く（[親と子](#親と子)）
- Issue の件名も同じ形式にする

## 本文

- 箇条書きで、1 項目に 1 つの変更。各項目は体言止め（例: `- ログイン失敗時のリトライ処理を追加`）
- フォーマット修正・lockfile などの機械的な変更は 1 項目にまとめる
- 差分に無い変更・影響・確認内容を書かない

## Issue のラベル

- 親 Issue には付け、子 Issue には付けない（[親と子](#親と子)）
- 種別に合うラベルを付ける（[対応表](git-commit-principles.md#種別)）
- 種別とは別に、内容に合えば次のラベルも付ける

| ラベル | 付ける Issue |
| --- | --- |
| `AI・開発フロー` | AGENTS.md・Skill・hook・Issue/PR テンプレートの変更 |
| `デザイン` | デザインファイル（`.pen`）の変更 |
| `インフラ` | デプロイ・Cloudflare の設定 |
| `調査・設計` | 実装の前に調べる・決める |
| `依存更新` | 依存パッケージ・Node の更新（Dependabot が付ける） |

## 親と子

機能の追加は、機能単位の親 Issue・親 PR と、作業単位の子 Issue・子 PR に分ける。1 PR で済みそうな機能でも、親 Issue から作る。

- 親 Issue: 何に困っていて、どうしたいか
- 子 Issue: そのための作業内容

理由:

- 1 Issue = 1 PR で `main` に出すと、Issue が作業の並びになり、どの機能に向かっているのかが見えない。親 Issue に実現したいことを書き、子 Issue をその下に並べて見えるようにする
- 子 PR は小さく保ち、AI にも人にもレビューしやすくする。機能全体は親 PR で追う

### 親

- Issue: [parent_template.md](../../.github/ISSUE_TEMPLATE/parent_template.md) で、実現したいことと必要な機能を書く
- PR: 親ブランチから `main` 宛て。最初の子 Issue に取りかかるときに、空コミットを積んでドラフトで作り、子 Issue がすべて終わったらレビュー待ちにする。「関連 Issue」に、親 Issue と子 Issue をすべて `Close #<番号>` で書く

### 子

- Issue: 作業ごとに作り、親 Issue のサブ Issue にする。1 子 Issue = 1 子 PR。「目的・背景」は「なし」とし、作業に要る事実は「詳細」に書く
- PR: 子の作業ブランチから親ブランチ宛て。「関連 Issue」には親 Issue を `Refs #<番号>` で書く。`Close` は `main` 宛てでしか効かないため、子 PR がマージされて作業が終わったら、子 Issue を手で閉じる
