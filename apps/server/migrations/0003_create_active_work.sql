-- Migration number: 0003 	 2026-12-13T00:00:00.000Z

-- 計測中の記録。同時に計測するのは 1 件だけなので、id を 1 に固定する
CREATE TABLE active_work (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  started_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

-- 計測中の記録に選んだラベル。計測中の記録を消すと NULL に戻る
ALTER TABLE labels ADD COLUMN active_work_id INTEGER REFERENCES active_work (id) ON DELETE SET NULL;
