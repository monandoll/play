-- 순위표. IP, 기기 식별자, 메일은 저장하지 않는다. who는 날짜별 해시(횟수 제한용).
CREATE TABLE IF NOT EXISTS ranks (
  n INTEGER PRIMARY KEY AUTOINCREMENT,
  id TEXT NOT NULL, score INTEGER NOT NULL, duration_ms INTEGER NOT NULL,
  nick TEXT NOT NULL, input TEXT NOT NULL, seed INTEGER NOT NULL, room TEXT,
  who TEXT NOT NULL, at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS ranks_board ON ranks (id, input, score DESC);
CREATE INDEX IF NOT EXISTS ranks_room ON ranks (room, id, input, score DESC);
CREATE INDEX IF NOT EXISTS ranks_who ON ranks (who, at);
