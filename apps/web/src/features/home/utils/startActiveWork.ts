import postActiveWork from "@/infra/api/postActiveWork";

/**
 * 選んだラベルで計測を始め、サーバーに計測中の記録を保存する。開始時刻は呼んだ時刻にする。
 * 失敗してやり直すときに同じ id を渡すと、計測中の記録は 1 件しかできない。
 * 1 回目が届いていて、ほかの画面で終了までされていたら、始めずに alreadyFinished を返す
 */
export const startActiveWork = (id: string, label: string | undefined) =>
  postActiveWork({
    id,
    started_at: new Date().toISOString(),
    label_id: label || null,
  });
