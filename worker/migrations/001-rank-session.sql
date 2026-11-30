-- 2026-11-30: 순위 등록에 세션 서명과 입력 기록을 남긴다(이미 만든 DB용).
ALTER TABLE ranks ADD COLUMN sig TEXT;
ALTER TABLE ranks ADD COLUMN raw TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS ranks_sig ON ranks (sig);
