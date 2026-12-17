-- Migration number: 0005 	 2026-12-17T00:00:00.000Z

-- 作業記録のラベルを 1 つにし、中間テーブルをやめて work_records.label_id に持たせる
ALTER TABLE work_records ADD COLUMN label_id TEXT REFERENCES labels (id) ON DELETE SET NULL;

-- ラベルが複数付いた記録は、作成が最も古いラベルを残す。画面で表示していたのと同じラベル
UPDATE work_records
SET label_id = (
  SELECT labels.id
  FROM work_record_labels
  JOIN labels ON labels.id = work_record_labels.label_id
  WHERE work_record_labels.work_record_id = work_records.id
  ORDER BY labels.created_at
  LIMIT 1
);

DROP TABLE work_record_labels;
