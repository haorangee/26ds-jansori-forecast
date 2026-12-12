-- 회원 이름(닉네임) 칸 추가 (Supabase SQL Editor에서 한 번 실행)
ALTER TABLE users ADD COLUMN IF NOT EXISTS name VARCHAR(20);
NOTIFY pgrst, 'reload schema';
