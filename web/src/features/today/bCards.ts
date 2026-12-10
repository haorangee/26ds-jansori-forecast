// B 담당(의·주) 오늘 카드 초안을 한 번에 만든다.
// A의 홈 화면은 여기 결과 + 식 카드(A)를 합쳐 selectTodayCards()로 3개를 고른다.
import type { CardDraft } from './card';
import type { AppUser } from '@/features/dev/testUser';
import type { Forecast } from '@/features/weather/kma';
import { weatherCards, weatherSummary } from '@/features/weather/rules';
import { checkupCard, homeTrainingCard } from '@/features/health/checkup';

export function bCardDrafts(user: AppUser, forecast: Forecast | null, now: Date): CardDraft[] {
  const home = forecast ? weatherCards(forecast, now) : [];
  const badWeather = forecast ? weatherSummary(forecast, now).level !== 'none' : false;
  const health = [checkupCard(user.birthYear, user.gender, now), homeTrainingCard(badWeather)];
  return [...home, ...health.filter((c): c is CardDraft => c !== null)];
}
