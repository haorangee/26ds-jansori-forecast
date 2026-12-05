# 오늘 카드 공통 형식 (A·B 합의용)

홈의 "오늘 할 일" 카드는 의·식·주 기능이 각자 만들고, `/today`가 모아서 3개를 고릅니다.
코드 정의는 `web/src/features/today/card.ts`에 있어요.

## 카드 초안 (`CardDraft`)

각 기능이 만들어서 넘기는 형태예요. DB의 `cards` 테이블 컬럼과 1:1로 맞춰져 있어요.

| 필드 | 타입 | 설명 | `cards` 컬럼 |
|---|---|---|---|
| `category` | `'health' \| 'food' \| 'home'` | 의·식·주 | `category` |
| `topicKey` | 아래 표 | 세부 기능 | `topic_key` |
| `title` | string | 카드 제목 | `title` |
| `body` | string? | 한 줄 설명 | `body` |
| `actionLabel` | string? | 버튼 문구 | `action_label` |
| `guideSlug` | string? | 가이드 slug (저장할 때 `guide_id`로 바꿈) | `guide_id` |
| `priority` | number | 클수록 위. 아래 기준 참고 | `priority` |
| `context` | object? | 노출 당시 정보 (기온, D-day 등) | `context` |

## topic_key (schema.sql CHECK 조건과 동일)

| category | topic_key | 만드는 사람 |
|---|---|---|
| health | `health_checkup`, `home_training` | B |
| food | `good_price_store`, `waste_sorting` | A |
| home | `cold_wave`, `freeze_pipe`, `heat_wave` | B |
| home | `bill_due` | (미정) |

## priority 기준

| 값 | 의미 | 예 |
|---|---|---|
| 120 이상 | 안전 (반드시 노출) | 동파·한파·폭염 |
| 100 | 오늘·내일 마감 | 건강검진 마감 30일 이내 |
| 60 | 오늘 하면 좋은 일 | 내일 아침 추움 |
| 30 | 여유 있을 때 | 홈트, 이번 주 착한가게 미션 |

## 고르는 규칙 (`selectTodayCards`)

1. priority 100 이상은 카테고리와 상관없이 먼저 넣어요.
2. 남은 자리는 아직 안 나온 카테고리의 가장 높은 카드로 채워요 (의·식·주 골고루).
3. 그래도 남으면 점수 순으로 채워요. 최대 3개.

## A가 연결할 곳

1. **식 카드**: `web/src/features/today/foodCards.ts` 의 `foodCardDrafts(user, now)` 를 채워 주세요.
   지금은 빈 배열을 돌려줘요. 예: 이번 주 착한가격가게 미션 →
   `{ category: 'food', topicKey: 'good_price_store', title: '착한가격가게 한 곳 가보기', priority: 30, guideSlug?: ... }`
2. **홈 화면**: 서버 컴포넌트에서 `getTodayCards(user)` (`features/today/service.ts`)를 부르면
   오늘 카드 3개(`Card[]`, id·position·response 포함)가 와요. 하루에 한 번만 골라 `cards` 테이블에 저장해요.
   실시간 데이터라 `<Suspense>` 안에서, `await connection()` 다음에 불러야 해요.
3. **API로 받고 싶으면**: `GET /api/today` (개발 중에는 `?reset=1` 로 오늘 카드를 다시 만들 수 있어요)
4. **체크**: 카드의 `id`로 A의 체크 API를 만들면 돼요. `card_responses`(카드당 1줄)와 `stamps`에 기록.
5. **사용자**: 지금은 `getCurrentUser()`(`features/dev/testUser.ts`)가 테스트 사용자(`db/seed/test_user.sql`)를 읽어요.
   온보딩·로그인이 생기면 이 함수만 바꾸면 돼요.
