-- 개발용 테스트 사용자 1명 (온보딩·로그인이 연결되기 전까지 A·B가 같이 쓴다)
-- id는 web/src/features/dev/testUser.ts 의 TEST_USER_ID 와 같아야 한다.
-- 여러 번 실행해도 안전하다.

INSERT INTO users (id, auth_provider, birth_year, gender, occupation, region_code)
VALUES ('00000000-0000-0000-0000-000000000001', 'anonymous', 2004, 'female', 'student', '1129060000')
ON CONFLICT (id) DO UPDATE SET
  birth_year = EXCLUDED.birth_year,
  gender = EXCLUDED.gender,
  occupation = EXCLUDED.occupation,
  region_code = EXCLUDED.region_code,
  updated_at = now();

INSERT INTO user_settings (user_id, notify_time, push_enabled)
VALUES ('00000000-0000-0000-0000-000000000001', '20:00', false)
ON CONFLICT (user_id) DO NOTHING;

-- 오늘 카드를 처음부터 다시 만들고 싶을 때 (개발용):
-- DELETE FROM cards WHERE user_id = '00000000-0000-0000-0000-000000000001' AND card_date = (now() AT TIME ZONE 'Asia/Seoul')::date;
