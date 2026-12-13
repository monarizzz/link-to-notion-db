-- Migration number: 0004 	 2026-12-14T00:00:00.000Z

-- 計測中の記録を複数持てるようにし、id を UUID にする。終了時に作る作業記録の id にも使う
CREATE TABLE active_work_new (
  id TEXT PRIMARY KEY,
  label_id TEXT REFERENCES labels (id) ON DELETE SET NULL,
  started_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

-- 今ある計測中の記録は、UUID（v4 の形）を付けて移す
INSERT INTO active_work_new (id, label_id, started_at, created_at)
SELECT
  lower(hex(randomblob(4))) || '-' ||
  lower(hex(randomblob(2))) || '-' ||
  '4' || substr(lower(hex(randomblob(2))), 2) || '-' ||
  substr('89ab', 1 + abs(random() % 4), 1) || substr(lower(hex(randomblob(2))), 2) || '-' ||
  lower(hex(randomblob(6))),
  label_id,
  started_at,
  created_at
FROM active_work;

DROP TABLE active_work;

ALTER TABLE active_work_new RENAME TO active_work;
