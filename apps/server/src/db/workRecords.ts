export type WorkRecordRow = {
  id: string;
  title: string | null;
  started_at: number;
  ended_at: number;
  created_at: number;
  updated_at: number;
};

/** 作業記録の行の日時を ISO 8601 にする */
export const toWorkRecordIsoDates = (row: WorkRecordRow) => ({
  ...row,
  started_at: new Date(row.started_at).toISOString(),
  ended_at: new Date(row.ended_at).toISOString(),
  created_at: new Date(row.created_at).toISOString(),
  updated_at: new Date(row.updated_at).toISOString(),
});

/** 作業記録の行に紐付いたラベルを付け、日時を ISO 8601 にして返す形にする */
export const toWorkRecordResponse = async (
  db: D1Database,
  row: WorkRecordRow,
) => {
  const { results: labels } = await db
    .prepare(
      "SELECT labels.id, labels.name, labels.color FROM work_record_labels JOIN labels ON labels.id = work_record_labels.label_id WHERE work_record_labels.work_record_id = ? ORDER BY labels.created_at",
    )
    .bind(row.id)
    .all<{ id: string; name: string; color: string }>();

  return { ...toWorkRecordIsoDates(row), labels };
};

/**
 * 作業記録とラベルの紐付けを作る文。batch に渡して 1 つのトランザクションで実行する。
 * activeWorkId を指定したら、その計測中の記録があるときだけ作る
 */
export const prepareInsertWorkRecord = (
  db: D1Database,
  row: WorkRecordRow,
  labelIds: string[],
  { activeWorkId }: { activeWorkId?: string } = {},
) => {
  const condition =
    activeWorkId !== undefined
      ? " WHERE EXISTS (SELECT 1 FROM active_work WHERE id = ?)"
      : "";
  const conditionValues = activeWorkId !== undefined ? [activeWorkId] : [];
  return [
    db
      .prepare(
        `INSERT INTO work_records (id, title, started_at, ended_at, created_at, updated_at) SELECT ?, ?, ?, ?, ?, ?${condition}`,
      )
      .bind(
        row.id,
        row.title,
        row.started_at,
        row.ended_at,
        row.created_at,
        row.updated_at,
        ...conditionValues,
      ),
    ...labelIds.map((labelId) =>
      db
        .prepare(
          `INSERT INTO work_record_labels (work_record_id, label_id) SELECT ?, ?${condition}`,
        )
        .bind(row.id, labelId, ...conditionValues),
    ),
  ];
};
