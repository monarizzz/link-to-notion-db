/** 指定したラベル ID が存在するか */
export const isLabelFound = async (
  db: D1Database,
  labelId: string,
): Promise<boolean> =>
  (await db
    .prepare("SELECT id FROM labels WHERE id = ?")
    .bind(labelId)
    .first()) !== null;
