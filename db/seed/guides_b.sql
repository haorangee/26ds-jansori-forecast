-- B 담당 가이드 시드 (주: 동파·한파·폭염 / 의: 건강검진·홈트)
-- Supabase SQL Editor에서 실행. slug가 같으면 내용을 덮어쓴다.
-- 문구는 초안이므로 팀에서 다듬은 뒤 다시 실행하면 된다.

INSERT INTO guides (slug, category, topic_key, title, summary, prepare_steps, action_steps, source_url) VALUES
(
  'freeze-pipe', 'home', 'freeze_pipe', '수도 동파 대비',
  '영하가 길게 이어지는 밤에는 수도 계량기와 배관이 얼 수 있어요.',
  '["수도 계량기함 안을 헌 옷이나 수건으로 채워 찬바람을 막아요", "외출하거나 잠들 때 수도꼭지를 조금 틀어 물이 흐르게 해요", "보일러는 끄지 말고 외출 모드로 두세요"]'::jsonb,
  '["미지근한 물수건으로 언 배관을 천천히 녹여요", "뜨거운 물이나 불은 배관이 터질 수 있어 쓰지 마세요", "계량기가 깨졌다면 관리사무소나 지역 수도사업소에 연락해요"]'::jsonb,
  'https://www.safekorea.go.kr'
),
(
  'cold-wave', 'home', 'cold_wave', '한파 대비',
  '아침 기온이 크게 떨어지는 날에는 몸과 집을 같이 챙겨요.',
  '["얇은 옷을 여러 겹 입고 모자·장갑·목도리를 챙겨요", "창문 틈에 문풍지를 붙이고 커튼을 쳐서 열이 빠져나가지 않게 해요", "외출 전 빙판길이 생길 곳을 미리 확인해요"]'::jsonb,
  '["몸이 떨리고 말이 어눌해지면 따뜻한 곳으로 옮기고 젖은 옷을 갈아입어요", "증상이 심하면 119에 연락해요"]'::jsonb,
  'https://www.safekorea.go.kr'
),
(
  'heat-wave', 'home', 'heat_wave', '폭염 대비',
  '낮 기온이 아주 높은 날에는 한낮 활동을 줄이고 물을 자주 마셔요.',
  '["목이 마르지 않아도 물을 자주 마셔요", "가장 더운 낮 시간(12~17시)에는 외출을 줄여요", "실내 온도를 자주 확인하고 환기해요"]'::jsonb,
  '["어지럽거나 두통이 나면 시원한 곳에서 쉬고 물을 마셔요", "의식이 흐려지면 바로 119에 연락해요"]'::jsonb,
  'https://www.safekorea.go.kr'
),
(
  'health-checkup', 'health', 'health_checkup', '국가 일반건강검진 받기',
  '일반건강검진은 2년에 한 번, 출생연도가 짝수면 짝수 해·홀수면 홀수 해에 받아요. 기한은 그해 12월 31일이에요.',
  '["국민건강보험공단 누리집이나 앱에서 올해 대상인지 조회해요", "가까운 지정 검진기관을 찾아 예약해요", "검진기관에서 안내한 금식 시간을 지켜요"]'::jsonb,
  '["신분증을 챙겨 예약한 날 검진기관에 가요", "결과는 우편이나 공단 앱으로 받아요"]'::jsonb,
  'https://www.nhis.or.kr'
),
(
  'home-training', 'health', 'home_training', '오늘의 홈트 15분',
  '집에서 도구 없이 할 수 있는 15분 루틴이에요.',
  '["목·어깨 스트레칭 3분", "스쿼트 15회 × 3세트 (6분)", "플랭크 30초 × 4세트 (6분)"]'::jsonb,
  '["통증이 느껴지면 바로 멈추고 쉬어요"]'::jsonb,
  NULL
)
ON CONFLICT (slug) DO UPDATE SET
  category = EXCLUDED.category,
  topic_key = EXCLUDED.topic_key,
  title = EXCLUDED.title,
  summary = EXCLUDED.summary,
  prepare_steps = EXCLUDED.prepare_steps,
  action_steps = EXCLUDED.action_steps,
  source_url = EXCLUDED.source_url,
  updated_at = now();
