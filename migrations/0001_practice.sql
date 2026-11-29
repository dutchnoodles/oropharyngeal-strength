CREATE TABLE sessions (
  date TEXT PRIMARY KEY,
  step INTEGER NOT NULL DEFAULT 0,
  reps INTEGER NOT NULL DEFAULT 0,
  version INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'partial' CHECK (status IN ('partial', 'completed')),
  last_operation TEXT
);
