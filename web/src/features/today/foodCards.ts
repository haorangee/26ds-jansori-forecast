// TODO(A): 식(food) 카테고리 카드 초안을 만든다. (착한가격가게 미션, 분리수거 등)
// 형식은 docs/card-format.md 참고. B의 getTodayCards()가 이 함수를 불러 의·주 카드와 합친다.
// A가 구현하기 전까지는 빈 배열을 돌려준다.
import type { CardDraft } from './card';
import type { AppUser } from '@/features/dev/testUser';

export async function foodCardDrafts(user: AppUser, now: Date): Promise<CardDraft[]> {
  void user;
  void now;
  return [];
}
