// /today 에서 쓰는 카드 고르기 규칙 (지금은 규칙 기반)
// 나중에 개인화 모델을 붙일 때는 이 함수만 바꾸면 된다.
import type { CardDraft, Category } from './card';
import { PRIORITY } from './card';

const MAX_CARDS = 3;

/**
 * 여러 기능이 만든 카드 초안 중 오늘 보여줄 3개를 고른다.
 * 1) 안전·마감 카드(priority >= DEADLINE)는 카테고리와 상관없이 먼저 넣는다.
 * 2) 남은 자리는 아직 안 나온 카테고리(의·식·주)의 가장 높은 카드로 채워 골고루 보이게 한다.
 * 3) 그래도 자리가 남으면 점수 순으로 채운다.
 * 결과는 점수 높은 순서이며, 배열 순서가 곧 position(1~3)이다.
 */
export function selectTodayCards(drafts: CardDraft[]): CardDraft[] {
  const sorted = [...drafts].sort((a, b) => b.priority - a.priority);
  const picked: CardDraft[] = [];
  const used = new Set<CardDraft>();
  const take = (c: CardDraft) => {
    if (picked.length < MAX_CARDS && !used.has(c)) {
      picked.push(c);
      used.add(c);
    }
  };

  // 1) 안전·마감
  sorted.filter((c) => c.priority >= PRIORITY.DEADLINE).forEach(take);

  // 2) 카테고리 골고루
  const covered = new Set<Category>(picked.map((c) => c.category));
  for (const c of sorted) {
    if (!covered.has(c.category)) {
      take(c);
      covered.add(c.category);
    }
  }

  // 3) 나머지
  sorted.forEach(take);

  return picked.sort((a, b) => b.priority - a.priority);
}
