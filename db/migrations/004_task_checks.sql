-- 이번 주 할 일(할 일 화면) 체크 기록. 체크 1개 = 스탬프 1개로 센다.
-- Supabase SQL Editor 에서 한 번 실행한다.
CREATE TABLE IF NOT EXISTS task_checks (
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    week_start  DATE NOT NULL,           -- 그 주 월요일 (한국 날짜)
    task_key    VARCHAR(60) NOT NULL,    -- 할 일 제목
    checked_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, week_start, task_key)
);
CREATE INDEX IF NOT EXISTS idx_task_checks_user_time ON task_checks(user_id, checked_at DESC);

NOTIFY pgrst, 'reload schema';
