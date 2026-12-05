// 오늘 카드 공통 형식 (A·B 공용)
// db/schema.sql 의 cards 테이블과 topic_key 목록을 그대로 따른다.
// 새 topic_key를 추가할 때는 schema.sql의 CHECK 조건도 같이 바꿔야 한다.

export type Category = 'health' | 'food' | 'home';

export const TOPICS = {
  health: ['health_checkup', 'home_training'],
  food: ['good_price_store', 'waste_sorting'],
  home: ['bill_due', 'cold_wave', 'freeze_pipe', 'heat_wave'],
} as const;

export type TopicKey = (typeof TOPICS)[Category][number];

/**
 * 각 기능이 만들어 내는 카드 초안.
 * DB에 저장되기 전 형태라 id, user_id, card_date, position은 없다.
 * /today 가 초안들을 모아 우선순위로 3개를 고르고 position(1~3)을 붙여 저장한다.
 */
export interface CardDraft {
  category: Category;
  topicKey: TopicKey;
  title: string;        // 카드 제목 (100자 이내)
  body?: string;        // 한 줄 설명
  actionLabel?: string; // 버튼 문구 (40자 이내)
  guideSlug?: string;   // guides.slug (저장할 때 guide_id로 바꾼다)
  /**
   * 우선순위 점수. 클수록 위에 놓인다.
   * 100 이상: 안전·마감 (반드시 노출) / 50~99: 오늘 할 만한 일 / 0~49: 여유 있을 때
   */
  priority: number;
  context?: Record<string, unknown>; // 노출 당시 정보 (기온 등). 나중에 개인화 학습 데이터로 쓴다
}

/** DB에서 읽어 온 카드 (cards 테이블 한 줄) */
export interface Card extends CardDraft {
  id: string;
  userId: string;
  cardDate: string; // YYYY-MM-DD (한국 날짜)
  position: 1 | 2 | 3 | null;
  guideId: string | null;
  response: 'done' | 'later' | 'skip' | null; // card_responses
}

export const PRIORITY = {
  SAFETY: 120,   // 동파·한파·폭염 위험
  DEADLINE: 100, // 오늘·내일 마감
  TODAY: 60,     // 오늘 하면 좋은 일
  LEISURE: 30,   // 여유 있을 때
} as const;
