// 약국 영업 상태 판정 (순수 함수, 시간은 분 단위)
// 데이터 형식: 국립중앙의료원 약국 API의 dutyTimeNs / dutyTimeNc, startTime / endTime ("0830", "2230", "2400")

export type OpenStatus = 'open' | 'closing' | 'later' | 'closed';

export interface Hours {
  start: string | null | undefined; // "0900"
  end: string | null | undefined;   // "2230"
}

export interface Judgement {
  status: OpenStatus;
  label: string;          // 화면에 쓰는 짧은 문구
  closesAt?: string;      // "22:30"
  opensAt?: string;       // "13:00"
  minutesLeft?: number;   // 영업 중일 때 마감까지 남은 분
}

/** 곧 마감으로 보는 기준 (분) */
export const CLOSING_SOON_MIN = 30;

/** "0830" → 510. 형식이 틀리면 null */
export function toMinutes(hhmm: string | null | undefined): number | null {
  if (!hhmm) return null;
  const s = hhmm.trim();
  if (!/^\d{3,4}$/.test(s)) return null;
  const v = s.padStart(4, '0');
  const h = Number(v.slice(0, 2));
  const m = Number(v.slice(2));
  if (m > 59 || h > 47) return null;
  return h * 60 + m;
}

/** 510 → "08:30", 1440 이상은 다음 날로 보고 "익일 01:00" */
export function formatClock(min: number): string {
  const nextDay = min >= 24 * 60 && min !== 24 * 60;
  const m = min % (24 * 60);
  const text = min === 24 * 60 ? '24:00' : `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  return nextDay ? `익일 ${text}` : text;
}

/**
 * 오늘 영업시간과 지금 시각(자정부터 지난 분)으로 상태를 정한다.
 * - 종료가 시작보다 이르거나 같으면 자정을 넘겨 영업하는 것으로 본다 (예: 1800~0200)
 * - 종료가 2400을 넘으면 그대로 다음 날 시각으로 본다 (예: 2600 = 익일 02:00)
 */
export function judge(hours: Hours, nowMin: number): Judgement {
  const s = toMinutes(hours.start);
  let e = toMinutes(hours.end);
  if (s === null || e === null) return { status: 'closed', label: '오늘 휴무' };
  if (e <= s) e += 24 * 60;

  if (nowMin < s) {
    return { status: 'later', label: `${formatClock(s)} 영업 시작`, opensAt: formatClock(s), closesAt: formatClock(e) };
  }
  if (nowMin >= e) {
    return { status: 'closed', label: '영업 종료', closesAt: formatClock(e) };
  }
  const left = e - nowMin;
  if (left <= CLOSING_SOON_MIN) {
    return { status: 'closing', label: `${left}분 후 마감`, closesAt: formatClock(e), minutesLeft: left };
  }
  return { status: 'open', label: `${formatClock(e)}까지 영업`, closesAt: formatClock(e), minutesLeft: left };
}

/** 화면 정렬 순서: 영업 중 → 곧 마감 → 곧 열림 → 종료 */
export const STATUS_ORDER: Record<OpenStatus, number> = { open: 0, closing: 1, later: 2, closed: 3 };
