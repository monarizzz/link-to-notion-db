import postActiveWork from "@/infra/api/postActiveWork";

/** 選んだラベルで計測を始め、サーバーに計測中の記録を保存する */
export const startActiveWork = (label: string | undefined) =>
  postActiveWork({ label_ids: label ? [label] : [] });
