-- 순위표. IP, 기기 식별자, 메일은 저장하지 않는다. who는 날짜별 해시(횟수 제한용).
-- score는 서버가 raw(입력 기록)로 다시 계산한 값이다. sig는 한 번만 쓸 수 있는 세션 서명.
CREATE TABLE IF NOT EXISTS ranks (
  n INTEGER PRIMARY KEY AUTOINCREMENT,
  id TEXT NOT NULL, score INTEGER NOT NULL, duration_ms INTEGER NOT NULL,
  nick TEXT NOT NULL, input TEXT NOT NULL, seed INTEGER NOT NULL, room TEXT,
  who TEXT NOT NULL, at INTEGER NOT NULL,
  sig TEXT, raw TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS ranks_sig ON ranks (sig);
CREATE INDEX IF NOT EXISTS ranks_board ON ranks (id, input, score DESC);
CREATE INDEX IF NOT EXISTS ranks_room ON ranks (room, id, input, score DESC);
CREATE INDEX IF NOT EXISTS ranks_who ON ranks (who, at);

-- 접속 이벤트. IP·쿠키·기기 식별자는 저장하지 않는다. who는 날짜별 해시라 다음 날이면 이어지지 않는다.
CREATE TABLE IF NOT EXISTS events (
  n INTEGER PRIMARY KEY AUTOINCREMENT,
  at INTEGER NOT NULL, day TEXT NOT NULL, who TEXT NOT NULL,
  name TEXT NOT NULL, slug TEXT NOT NULL, source TEXT NOT NULL, detail TEXT NOT NULL DEFAULT '',
  input TEXT NOT NULL DEFAULT '', score INTEGER, valid INTEGER NOT NULL DEFAULT 1, via TEXT NOT NULL DEFAULT '',
  duration_ms INTEGER NOT NULL DEFAULT 0, nick TEXT NOT NULL DEFAULT '',
  country TEXT NOT NULL DEFAULT '', device TEXT NOT NULL DEFAULT '', streamer INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS events_day ON events (day, who);
CREATE INDEX IF NOT EXISTS events_at ON events (at);
CREATE INDEX IF NOT EXISTS events_streamer ON events (streamer, day);
