// 관공서 공휴일 (대체공휴일 포함). 약국 API의 공휴일 영업시간(8번)을 쓸지 정할 때만 쓴다.
// 출처: 우주항공청 2027년 월력요항(2026.06.29 발표). 임시공휴일·선거일이 새로 정해지면 여기에 추가.
import { kstDateString, toKst } from '@/lib/kst';

export const HOLIDAYS = new Set<string>([
  // 2026 (남은 날)
  '2026-12-25',
  // 2027
  '2027-01-01',
  '2027-02-06', '2027-02-07', '2027-02-08', '2027-02-09', // 설날 + 대체
  '2027-03-01',
  '2027-05-01', '2027-05-03', // 노동절 + 대체
  '2027-05-05',
  '2027-05-13', // 부처님오신날
  '2027-06-06',
  '2027-07-17', '2027-07-19', // 제헌절 + 대체
  '2027-08-15', '2027-08-16',
  '2027-09-14', '2027-09-15', '2027-09-16', // 추석
  '2027-10-03', '2027-10-04',
  '2027-10-09', '2027-10-11',
  '2027-12-25', '2027-12-27',
]);

export function isHoliday(date: Date): boolean {
  return HOLIDAYS.has(kstDateString(date));
}

/** 약국 API 요일 번호: 월 1 … 일 7, 공휴일 8 */
export function dutyDay(date: Date): number {
  if (isHoliday(date)) return 8;
  const k = toKst(date);
  const wd = new Date(Date.UTC(k.year, k.month - 1, k.day)).getUTCDay(); // 0=일
  return wd === 0 ? 7 : wd;
}

/** KST 기준 자정부터 지난 분 */
export function kstMinutes(date: Date): number {
  const k = toKst(date);
  return k.hour * 60 + k.minute;
}
