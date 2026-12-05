# 잔소리 예보 ERD

의·식·주는 독립 기능 영역입니다. 오늘 항목은 공통 카드 테이블에 기록하지만, `category`와 `topic_key`로 화면 및 알림을 분리합니다.

```mermaid
erDiagram
    REGIONS o|--o{ USERS : serves
    REGIONS o|--o{ USER_LOCATIONS : locates
    REGIONS ||--o{ GOOD_STORES : contains
    REGIONS ||--o{ WASTE_SCHEDULES : defines
    USERS ||--|| USER_SETTINGS : configures
    USERS ||--o{ USER_TOPIC_PREFERENCES : selects
    USERS ||--o{ CONSENTS : agrees
    USERS ||--o| USER_LOCATIONS : sets
    USERS ||--o{ CARDS : receives
    USERS ||--o{ BILLS : registers
    USERS ||--o{ PUSH_SUBSCRIPTIONS : subscribes
    USERS ||--o{ NOTIFICATIONS : receives
    USERS ||--o{ STAMPS : earns
    USERS ||--o{ EVENT_LOGS : generates
    GUIDES ||--o{ CARDS : explains
    CARDS ||--o| CARD_RESPONSES : records
    CARDS ||--o| STAMPS : rewards
    CARDS ||--o{ NOTIFICATIONS : triggers

    REGIONS {
        varchar code PK
        varchar sido
        varchar sigungu
        varchar eupmyeondong
        int nx
        int ny
    }
    USERS {
        uuid id PK
        varchar auth_provider
        int birth_year
        varchar gender
        varchar occupation
        varchar region_code FK
    }
    USER_SETTINGS {
        uuid user_id PK,FK
        time notify_time
        boolean push_enabled
    }
    USER_TOPIC_PREFERENCES {
        uuid user_id PK,FK
        varchar topic_key PK
        varchar category
        boolean enabled
        boolean push_enabled
    }
    USER_LOCATIONS {
        uuid user_id PK,FK
        numeric latitude
        numeric longitude
        varchar region_code FK
    }
    GUIDES {
        uuid id PK
        varchar category
        varchar topic_key
        varchar title
        jsonb action_steps
    }
    CARDS {
        uuid id PK
        uuid user_id FK
        date card_date
        varchar category
        varchar topic_key
        uuid guide_id FK
    }
    CARD_RESPONSES {
        uuid card_id PK,FK
        varchar response
        timestamptz responded_at
    }
    STAMPS {
        uuid id PK
        uuid user_id FK
        uuid card_id FK
        date stamp_date
    }
    GOOD_STORES {
        uuid id PK
        varchar region_code FK
        varchar name
        numeric lat
        numeric lng
    }
    WASTE_SCHEDULES {
        uuid id PK
        varchar region_code FK
        varchar waste_type
        smallint weekday
    }
    WEATHER_FORECASTS {
        int nx PK
        int ny PK
        timestamptz fcst_at PK
        numeric tmn
        numeric tmx
    }
    BILLS {
        uuid id PK
        uuid user_id FK
        varchar kind
        varchar recurrence
        date due_date
        smallint day_of_month
    }
    PUSH_SUBSCRIPTIONS {
        uuid id PK
        uuid user_id FK
        text endpoint
        timestamptz revoked_at
    }
    NOTIFICATIONS {
        uuid id PK
        uuid user_id FK
        uuid card_id FK
        varchar category
        varchar topic_key
        timestamptz scheduled_at
        varchar status
    }
    CONSENTS {
        uuid id PK
        uuid user_id FK
        varchar type
        boolean agreed
    }
    EVENT_LOGS {
        bigint id PK
        uuid user_id FK
        varchar event_type
        jsonb props
    }
```

## 기능 코드

| 영역 | category | topic_key |
|---|---|---|
| 의 | health | health_checkup, home_training |
| 식 | food | good_price_store, waste_sorting |
| 주 | home | bill_due, cold_wave, freeze_pipe, heat_wave |

## 적용 메모

- 전체 PostgreSQL DDL은 [`db/schema.sql`](../db/schema.sql)에 있습니다.
- 1km 검색은 사용자 좌표와 가게 좌표로 계산합니다. 데이터가 커지면 PostGIS 공간 인덱스를 적용합니다.
- MVP 보상은 카드 완료 스탬프입니다. 현금성 포인트 적립·사용은 포함하지 않았습니다.
- 건강검진 및 날씨 기준은 API/제품 규칙으로 계산하며 DB에는 카드와 알림 이력을 저장합니다.
- 성별과 위치는 선택/필요 시에만 수집하고 푸시·위치 동의를 별도로 기록합니다.
