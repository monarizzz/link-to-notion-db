import postActiveWork from "@/infra/api/postActiveWork";
import type { ActiveWork } from "@/infra/client";

/**
 * 選んだラベルで計測を始め、サーバーに計測中の記録を保存する。開始時刻は呼んだ時刻にする。
 * 失敗してやり直すときに同じ id を渡すと、計測中の記録は 1 件しかできない。
 * 1 回目が届いていて、ほかの画面で終了までされていたら、別の id で新しく始める
 */
export const startActiveWork = async (
  id: string,
  label: string | undefined,
): Promise<ActiveWork> => {
  const input = {
    started_at: new Date().toISOString(),
    label_id: label || null,
  };

  const result = await postActiveWork({ id, ...input });
  if (result.status === "started") return result.activeWork;

  const restarted = await postActiveWork({
    id: crypto.randomUUID(),
    ...input,
  });
  if (restarted.status === "started") return restarted.activeWork;
  throw new Error("計測を開始できませんでした");
};
