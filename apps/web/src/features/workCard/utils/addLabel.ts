import getLabels from "@/infra/api/getLabels";
import postLabel from "@/infra/api/postLabel";
import type { Label } from "@/infra/client";
import { LABEL_COLORS } from "@/libs/labels/constants/labelColors";

/*
 * 名前からラベルを用意する。同名のラベルがあればそれを返し、無ければ作る。
 * 色は既存のラベル数に応じて LABEL_COLORS を順に使う
 */
export const addLabel = async (
  name: string,
  labels: Label[],
): Promise<Label> => {
  const trimmed = name.trim();
  const existing = labels.find((label) => label.name === trimmed);
  if (existing) return existing;

  const color = LABEL_COLORS[labels.length % LABEL_COLORS.length];
  const result = await postLabel({ name: trimmed, color });
  if (result.status === "created") return result.label;

  /* 手元の一覧が古く、同名のラベルが既に作られていた */
  const latest = await getLabels();
  const conflicted = latest.find((label) => label.name === trimmed);
  if (!conflicted) {
    throw new Error(`同名のラベル「${trimmed}」が見つかりませんでした`);
  }
  return conflicted;
};
