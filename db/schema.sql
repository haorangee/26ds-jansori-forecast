-- 잔소리 예보 PostgreSQL schema
-- 의(health), 식(food), 주(home)는 독립된 기능 영역이다.
-- cards는 세 영역의 오늘 항목을 같은 방식으로 저장하는 공통 기록 테이블이다.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 지역 기준: 주소, 생활쓰레기 일정, 날씨 격자 연결
CREATE TABLE regions (
    code           VARCHAR(10) PRIMARY KEY,
    sido           VARCHAR(40) NOT NULL,
    sigungu        VARCHAR(40) NOT NULL,
    eupmyeondong   VARCHAR(40) NOT NULL,
    lat            NUMERIC(9,6),
    lng            NUMERIC(9,6),
    nx             INT,
    ny             INT,
    is_supported   BOOLEAN NOT NULL DEFAULT FALSE,
    CHECK (lat IS NULL OR lat BETWEEN -90 AND 90),
    CHECK (lng IS NULL OR lng BETWEEN -180 AND 180)
);

-- 사용자 프로필. 성별은 선택이며, 나이는 출생연도로부터 계산한다.
CREATE TABLE users (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    auth_provider     VARCHAR(20) NOT NULL DEFAULT 'anonymous'
                      CHECK (auth_provider IN ('anonymous', 'password', 'kakao', 'toss')),
    provider_user_id  VARCHAR(100), -- password 로그인이면 아이디
    password_hash     TEXT,         -- password 로그인만 (scrypt)
    name              VARCHAR(20),  -- 회원가입 때 받은 이름
    birth_year        INT CHECK (birth_year BETWEEN 1900 AND 2100),
    gender            VARCHAR(24)
                      CHECK (gender IN ('female', 'male', 'other', 'prefer_not_to_say')),
    occupation        VARCHAR(20)
                      CHECK (occupation IN ('student', 'job_seeker', 'employee', 'other')),
    region_code       VARCHAR(10) REFERENCES regions(code),
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at        TIMESTAMPTZ,
    CHECK (
        (auth_provider = 'anonymous' AND provider_user_id IS NULL) OR
        (auth_provider <> 'anonymous' AND provider_user_id IS NOT NULL)
    ),
    CHECK (auth_provider <> 'password' OR password_hash IS NOT NULL)
);
CREATE UNIQUE INDEX uq_users_provider_identity
    ON users(auth_provider, provider_user_id)
    WHERE provider_user_id IS NOT NULL;

-- 기본 알림 설정. 항목별 선택은 user_topic_preferences에서 관리한다.
CREATE TABLE user_settings (
    user_id       UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    notify_time   TIME NOT NULL DEFAULT '20:00',
    push_enabled  BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 온보딩에서 선택한 의·식·주 세부 기능과 기능별 알림 설정
CREATE TABLE user_topic_preferences (
    user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category      VARCHAR(10) NOT NULL CHECK (category IN ('health', 'food', 'home')),
    topic_key     VARCHAR(30) NOT NULL,
    enabled       BOOLEAN NOT NULL DEFAULT TRUE,
    push_enabled  BOOLEAN NOT NULL DEFAULT TRUE,
    notify_time   TIME,
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, topic_key),
    CHECK (
        (category = 'health' AND topic_key IN ('health_checkup', 'home_training')) OR
        (category = 'food' AND topic_key IN ('good_price_store', 'waste_sorting')) OR
        (category = 'home' AND topic_key IN ('bill_due', 'cold_wave', 'freeze_pipe', 'heat_wave'))
    )
);
CREATE INDEX idx_topic_preferences_enabled
    ON user_topic_preferences(user_id, category, enabled);

-- 약관/권한 동의 이력. 민감할 수 있는 위치와 푸시 동의만 별도 기록한다.
CREATE TABLE consents (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type        VARCHAR(24) NOT NULL CHECK (type IN ('privacy_required', 'push', 'location')),
    agreed      BOOLEAN NOT NULL,
    version     VARCHAR(20) NOT NULL,
    agreed_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_consents_user ON consents(user_id, type, agreed_at DESC);

-- 사용자가 지도에서 직접 지정한 기준 위치. GPS는 사용자가 선택한 경우에만 저장한다.
CREATE TABLE user_locations (
    user_id       UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    region_code   VARCHAR(10) REFERENCES regions(code),
    latitude      NUMERIC(9,6) NOT NULL CHECK (latitude BETWEEN -90 AND 90),
    longitude     NUMERIC(9,6) NOT NULL CHECK (longitude BETWEEN -180 AND 180),
    source        VARCHAR(16) NOT NULL CHECK (source IN ('map_pin', 'device_gps')),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 해결 가이드와 추천 콘텐츠. 실제 화면은 category별로 따로 노출한다.
CREATE TABLE guides (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug           VARCHAR(60) NOT NULL UNIQUE,
    category       VARCHAR(10) NOT NULL CHECK (category IN ('health', 'food', 'home')),
    topic_key      VARCHAR(30) NOT NULL,
    title          VARCHAR(100) NOT NULL,
    summary        TEXT,
    prepare_steps  JSONB NOT NULL DEFAULT '[]'::jsonb,
    action_steps   JSONB NOT NULL DEFAULT '[]'::jsonb,
    source_url     TEXT,
    is_active      BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (
        (category = 'health' AND topic_key IN ('health_checkup', 'home_training')) OR
        (category = 'food' AND topic_key IN ('good_price_store', 'waste_sorting')) OR
        (category = 'home' AND topic_key IN ('bill_due', 'cold_wave', 'freeze_pipe', 'heat_wave'))
    )
);
CREATE INDEX idx_guides_category_topic ON guides(category, topic_key, is_active);

-- 오늘 카드/미션 노출 기록. 각 카테고리를 구분해 조회한다.
CREATE TABLE cards (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    card_date     DATE NOT NULL,
    category      VARCHAR(10) NOT NULL CHECK (category IN ('health', 'food', 'home')),
    topic_key     VARCHAR(30) NOT NULL,
    title         VARCHAR(100) NOT NULL,
    body          TEXT,
    action_label  VARCHAR(40),
    guide_id      UUID REFERENCES guides(id) ON DELETE SET NULL,
    priority      INT NOT NULL DEFAULT 0,
    position      SMALLINT CHECK (position BETWEEN 1 AND 3),
    context       JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    shown_at      TIMESTAMPTZ,
    UNIQUE (user_id, card_date, topic_key),
    UNIQUE (id, user_id),
    CHECK (
        (category = 'health' AND topic_key IN ('health_checkup', 'home_training')) OR
        (category = 'food' AND topic_key IN ('good_price_store', 'waste_sorting')) OR
        (category = 'home' AND topic_key IN ('bill_due', 'cold_wave', 'freeze_pipe', 'heat_wave'))
    )
);
CREATE INDEX idx_cards_user_date_category ON cards(user_id, card_date, category, position);

-- 카드별 현재 응답. 나중에/건너뛰기 후 완료하면 같은 행을 갱신한다.
CREATE TABLE card_responses (
    card_id       UUID PRIMARY KEY,
    user_id       UUID NOT NULL,
    response      VARCHAR(10) NOT NULL CHECK (response IN ('done', 'later', 'skip')),
    responded_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    FOREIGN KEY (card_id, user_id) REFERENCES cards(id, user_id) ON DELETE CASCADE
);
CREATE INDEX idx_responses_user_time ON card_responses(user_id, responded_at DESC);

-- 완료 보상은 MVP에서 의·식·주 공통 포인트가 아닌 카드별 스탬프로 제공한다.
CREATE TABLE stamps (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    card_id     UUID NOT NULL UNIQUE REFERENCES cards(id) ON DELETE CASCADE,
    stamp_date  DATE NOT NULL,
    earned_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_stamps_user_date ON stamps(user_id, stamp_date DESC);

-- 할 일 화면(이번 주 할 일) 체크. 체크 1개 = 스탬프 1개로 센다.
CREATE TABLE task_checks (
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    week_start  DATE NOT NULL,
    task_key    VARCHAR(60) NOT NULL,
    checked_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, week_start, task_key)
);
CREATE INDEX idx_task_checks_user_time ON task_checks(user_id, checked_at DESC);

-- 클릭/열람/푸시 반응 분석. props에는 민감정보를 넣지 않는다.
CREATE TABLE event_logs (
    id           BIGSERIAL PRIMARY KEY,
    user_id      UUID REFERENCES users(id) ON DELETE SET NULL,
    event_type   VARCHAR(40) NOT NULL,
    target_type  VARCHAR(20),
    target_id    UUID,
    props        JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_event_logs_user_time ON event_logs(user_id, created_at DESC);

-- 식: 착한가격가게. 사용자 지정 좌표에서 1km 이내를 거리 계산해 필터링한다.
CREATE TABLE good_stores (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_id    VARCHAR(80),
    sido         VARCHAR(40) NOT NULL,
    sigungu      VARCHAR(40) NOT NULL,
    region_code  VARCHAR(10) REFERENCES regions(code),
    category     VARCHAR(50),
    name         VARCHAR(100) NOT NULL,
    address      VARCHAR(200),
    lat          NUMERIC(9,6) CHECK (lat IS NULL OR lat BETWEEN -90 AND 90),
    lng          NUMERIC(9,6) CHECK (lng IS NULL OR lng BETWEEN -180 AND 180),
    menus        JSONB NOT NULL DEFAULT '[]'::jsonb,
    source_date  DATE,
    UNIQUE (sigungu, name, address)
);
CREATE INDEX idx_good_stores_region_coords ON good_stores(region_code, lat, lng);
CREATE INDEX idx_good_stores_sido_sigungu ON good_stores(sido, sigungu);

-- 식: 읍·면·동별 분리수거/생활쓰레기 배출 요일. 한 종류가 여러 요일이면 행을 나눈다.
CREATE TABLE waste_schedules (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    region_code    VARCHAR(10) NOT NULL REFERENCES regions(code) ON DELETE CASCADE,
    waste_type     VARCHAR(20) NOT NULL
                   CHECK (waste_type IN ('general', 'food', 'recyclable', 'large_item')),
    weekday        SMALLINT NOT NULL CHECK (weekday BETWEEN 0 AND 6), -- 0=일요일
    instruction    TEXT,
    valid_from     DATE NOT NULL DEFAULT CURRENT_DATE,
    valid_to       DATE,
    source_url     TEXT,
    CHECK (valid_to IS NULL OR valid_to >= valid_from),
    UNIQUE (region_code, waste_type, weekday, valid_from)
);
CREATE INDEX idx_waste_schedules_region ON waste_schedules(region_code, waste_type, valid_from);

-- 주: 기상청 단기예보 캐시. 예보값으로 동파/한파/폭염 규칙을 계산한다.
CREATE TABLE weather_forecasts (
    nx            INT NOT NULL,
    ny            INT NOT NULL,
    fcst_at       TIMESTAMPTZ NOT NULL,
    base_at       TIMESTAMPTZ NOT NULL,
    tmp           NUMERIC(4,1),
    tmn           NUMERIC(4,1),
    tmx           NUMERIC(4,1),
    collected_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (nx, ny, fcst_at)
);

-- 주: 사용자가 등록하는 월 반복 납부일 또는 1회 납부일/세금 기한
CREATE TABLE bills (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind          VARCHAR(24) NOT NULL
                  CHECK (kind IN ('rent', 'maintenance', 'electricity', 'gas', 'water', 'telecom', 'tax', 'other')),
    custom_label  VARCHAR(80),
    recurrence    VARCHAR(10) NOT NULL DEFAULT 'monthly'
                  CHECK (recurrence IN ('once', 'monthly')),
    due_date      DATE,
    day_of_month  SMALLINT CHECK (day_of_month BETWEEN 1 AND 31),
    auto_pay      BOOLEAN NOT NULL DEFAULT FALSE,
    active        BOOLEAN NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (
        (recurrence = 'once' AND due_date IS NOT NULL AND day_of_month IS NULL) OR
        (recurrence = 'monthly' AND due_date IS NULL AND day_of_month IS NOT NULL)
    )
);
CREATE INDEX idx_bills_user_active_due ON bills(user_id, active, due_date, day_of_month);

-- 웹 푸시 구독. 한 사용자/브라우저마다 구독 endpoint가 다를 수 있다.
CREATE TABLE push_subscriptions (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    endpoint    TEXT NOT NULL UNIQUE,
    p256dh      TEXT NOT NULL,
    auth        TEXT NOT NULL,
    user_agent  TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    revoked_at  TIMESTAMPTZ
);
CREATE INDEX idx_push_subscriptions_user_active ON push_subscriptions(user_id, created_at)
    WHERE revoked_at IS NULL;

-- 의·식·주 카테고리/세부 항목을 유지한 발송 기록
CREATE TABLE notifications (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    card_id        UUID REFERENCES cards(id) ON DELETE SET NULL,
    category       VARCHAR(10) NOT NULL CHECK (category IN ('health', 'food', 'home')),
    topic_key      VARCHAR(30) NOT NULL,
    scheduled_at   TIMESTAMPTZ NOT NULL,
    sent_at        TIMESTAMPTZ,
    status         VARCHAR(12) NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending', 'sent', 'failed', 'cancelled')),
    attempt_count  SMALLINT NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
    error          TEXT,
    opened_at      TIMESTAMPTZ,
    UNIQUE (user_id, topic_key, scheduled_at),
    CHECK (
        (category = 'health' AND topic_key IN ('health_checkup', 'home_training')) OR
        (category = 'food' AND topic_key IN ('good_price_store', 'waste_sorting')) OR
        (category = 'home' AND topic_key IN ('bill_due', 'cold_wave', 'freeze_pipe', 'heat_wave'))
    )
);
CREATE INDEX idx_notifications_due ON notifications(status, scheduled_at)
    WHERE status = 'pending';
CREATE INDEX idx_notifications_user_time ON notifications(user_id, scheduled_at DESC);
