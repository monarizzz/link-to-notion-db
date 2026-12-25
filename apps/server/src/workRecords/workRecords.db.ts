import { EXISTING_LABEL_ID_SQL } from "../labels/labels.db";

type LabelRow = { id: string; name: string; color: string };

export type WorkRecordRow = {
  id: string;
  title: string | null;
  label_id: string | null;
  started_at: number;
  ended_at: number;
  created_at: number;
  updated_at: number;
};

/** 作業記録の行の日時を ISO 8601 にし、label_id をラベルに置き換えて返す形にする */
export const toWorkRecordJson = (
  row: WorkRecordRow,
  label: LabelRow | null,
) => ({
  id: row.id,
  title: row.title,
  started_at: new Date(row.started_at).toISOString(),
  ended_at: new Date(row.ended_at).toISOString(),
  created_at: new Date(row.created_at).toISOString(),
  updated_at: new Date(row.updated_at).toISOString(),
  label,
});

/** 作業記録の行に付いたラベルを引いて、返す形にする */
export const toWorkRecordResponse = async (
  db: D1Database,
  row: WorkRecordRow,
) => {
  const label =
    row.label_id !== null
      ? await db
          .prepare("SELECT id, name, color FROM labels WHERE id = ?")
          .bind(row.label_id)
          .first<LabelRow>()
      : null;

  return toWorkRecordJson(row, label);
};

/** 作業記録を作る文。label_id のラベルが無ければラベルなしで作る。activeWorkId を指定したら、その計測中の記録があるときだけ作る。
   isExistingKept が true なら、同じ id の作業記録があるときは何もしない */
export const prepareInsertWorkRecord = (
  db: D1Database,
  row: WorkRecordRow,
  {
    activeWorkId,
    isExistingKept = false,
  }: { activeWorkId?: string; isExistingKept?: boolean } = {},
) => {
  const condition =
    activeWorkId !== undefined
      ? " WHERE EXISTS (SELECT 1 FROM active_work WHERE id = ?)"
      : /* WHERE が無いと、続く ON CONFLICT の ON が JOIN の条件と区別できない */
        " WHERE true";
  const onConflict = isExistingKept ? " ON CONFLICT (id) DO NOTHING" : "";
  const conditionValues = activeWorkId !== undefined ? [activeWorkId] : [];
  return db
    .prepare(
      `INSERT INTO work_records (id, title, label_id, started_at, ended_at, created_at, updated_at) SELECT ?, ?, ${EXISTING_LABEL_ID_SQL}, ?, ?, ?, ?${condition}${onConflict}`,
    )
    .bind(
      row.id,
      row.title,
      row.label_id,
      row.started_at,
      row.ended_at,
      row.created_at,
      row.updated_at,
      ...conditionValues,
    );
};
