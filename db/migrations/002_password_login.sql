-- 아이디·비밀번호 로그인 추가 (Supabase SQL Editor에서 한 번 실행)
-- 아이디는 users.provider_user_id 에 저장하고 auth_provider = 'password' 로 구분한다.
-- 기존 uq_users_provider_identity 인덱스가 아이디 중복을 막아 준다.

ALTER TABLE users DROP CONSTRAINT IF EXISTS users_auth_provider_check;
ALTER TABLE users ADD CONSTRAINT users_auth_provider_check
  CHECK (auth_provider IN ('anonymous', 'password', 'kakao', 'toss'));

ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT;

ALTER TABLE users DROP CONSTRAINT IF EXISTS users_password_hash_check;
ALTER TABLE users ADD CONSTRAINT users_password_hash_check
  CHECK (auth_provider <> 'password' OR password_hash IS NOT NULL);
