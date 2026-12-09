import getLabels from "@/infra/api/getLabels";
import postLabel from "@/infra/api/postLabel";
import type { Label } from "@/infra/client";

/**
 * 名前からラベルを用意する。同名のラベルがあればそれを返し、無ければ作る。
 * 色を選ぶ UI がまだ無いため、色は送らず API が決めた色で作る
 */
export const addLabel = async (
  name: string,
  labels: Label[],
): Promise<Label> => {
  const trimmed = name.trim();
  const existing = labels.find((label) => label.name === trimmed);
  if (existing) return existing;

  const result = await postLabel({ name: trimmed });
  if (result.status === "created") return result.label;

  /* 手元の一覧が古く、同名のラベルが既に作られていた */
  const latest = await getLabels();
  const conflicted = latest.find((label) => label.name === trimmed);
  if (!conflicted) {
    throw new Error(`同名のラベル「${trimmed}」が見つかりませんでした`);
  }
  return conflicted;
};
