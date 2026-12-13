-- Migration number: 0003 	 2026-12-13T00:00:00.000Z

-- 計測中の記録。同時に計測するのは 1 件だけなので、id を 1 に固定する
CREATE TABLE active_work (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  label_id TEXT REFERENCES labels (id) ON DELETE SET NULL,
  started_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
