// 의: 국가 일반건강검진 대상 안내 규칙
// 일반건강검진은 2년에 한 번이며, 출생연도가 짝수인 사람은 짝수 해, 홀수인 사람은 홀수 해가 대상이다.
// 검진 기한은 그해 12월 31일. 직장가입자 비사무직 등은 예외가 있어, 화면에서 반드시
// '정확한 대상 여부는 국민건강보험공단에서 확인'을 함께 안내한다.
import type { CardDraft } from '@/features/today/card';
import { PRIORITY } from '@/features/today/card';
import { daysBetweenKst, fromKst, toKst } from '@/lib/kst';

export const NHIS_URL = 'https://www.nhis.or.kr';
const MIN_AGE = 20; // 만 20세 이상 (출생연도 기준 그해 20세가 되는 사람부터)

export type Gender = 'female' | 'male' | 'other' | 'prefer_not_to_say' | null;

export interface CheckupInfo {
  year: number;               // 기준 연도 (한국 시간)
  eligibleThisYear: boolean;  // 올해 대상인지
  parity: '짝수' | '홀수';     // 본인 출생연도
  nextYear: number | null;    // 다음 대상 연도 (나이 미달이면 20세가 되는 첫 대상 연도)
  deadline: string;           // 올해 기한 YYYY-12-31
  dday: number;               // 올해 12월 31일까지 남은 날 (당일 0)
  cervicalScreening: boolean; // 여성 20세 이상: 자궁경부암 검진도 같은 주기로 안내
}

export function checkupInfo(birthYear: number, gender: Gender, now = new Date()): CheckupInfo {
  const year = toKst(now).year;
  const age = year - birthYear;
  const sameParity = (birthYear % 2 + 2) % 2 === (year % 2 + 2) % 2;
  const eligibleThisYear = age >= MIN_AGE && sameParity;

  let nextYear: number | null = null;
  for (let y = year + (eligibleThisYear ? 2 : 1); y <= year + 25; y++) {
    if (y - birthYear >= MIN_AGE && (y - birthYear) % 2 === 0) { nextYear = y; break; }
  }

  const dec31 = fromKst(year, 12, 31, 12);
  return {
    year,
    eligibleThisYear,
    parity: birthYear % 2 === 0 ? '짝수' : '홀수',
    nextYear,
    deadline: `${year}-12-31`,
    dday: daysBetweenKst(now, dec31),
    cervicalScreening: gender === 'female' && age >= MIN_AGE,
  };
}

/** 의(health) 카테고리: 건강검진 카드. 올해 대상이 아니면 카드를 만들지 않는다 */
export function checkupCard(birthYear: number | null, gender: Gender, now = new Date()): CardDraft | null {
  if (!birthYear) return null;
  const info = checkupInfo(birthYear, gender, now);
  if (!info.eligibleThisYear) return null;

  // 마감 30일 이내면 마감 카드로 올리고, 그 전에는 여유 있을 때 보여준다
  const urgent = info.dday <= 30;
  return {
    category: 'health',
    topicKey: 'health_checkup',
    title: '건강검진 예약하기',
    body: `${info.year}년 ${info.parity}년생 대상 · 12월 31일 마감 (D-${info.dday})`,
    actionLabel: '대상 확인하기',
    guideSlug: 'health-checkup',
    priority: urgent ? PRIORITY.DEADLINE : PRIORITY.LEISURE,
    context: { dday: info.dday, cervical: info.cervicalScreening },
  };
}

/** 의(health) 카테고리: 홈트 카드. 춥거나 더운 날에는 조금 더 위로 올린다 */
export function homeTrainingCard(badWeather: boolean): CardDraft {
  return {
    category: 'health',
    topicKey: 'home_training',
    title: '15분 홈트',
    body: badWeather ? '밖이 험한 날이라 실내 운동을 추천해요' : '스트레칭부터 가볍게 시작해요',
    actionLabel: '루틴 보기',
    guideSlug: 'home-training',
    priority: badWeather ? PRIORITY.TODAY - 10 : PRIORITY.LEISURE,
    context: { badWeather },
  };
}
