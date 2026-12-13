/** 指定したラベル ID が存在するか */
export const isAllLabelsFound = async (
  db: D1Database,
  labelIds: string[],
): Promise<boolean> => {
  if (labelIds.length === 0) return true;
  const { results } = await db
    .prepare(
      `SELECT id FROM labels WHERE id IN (${labelIds.map(() => "?").join(", ")})`,
    )
    .bind(...labelIds)
    .all<{ id: string }>();
  return results.length === labelIds.length;
};
