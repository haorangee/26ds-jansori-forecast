// 한국 시간(KST, UTC+9) 계산 도우미. 한국은 서머타임이 없어 +9시간 고정이다.
// 서버(Vercel)는 UTC로 돌기 때문에 날짜·시각은 항상 이 함수들을 거쳐서 만든다.

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

export interface KstParts {
  year: number;
  month: number; // 1~12
  day: number;
  hour: number;
  minute: number;
}

/** 실제 시각(Date)을 한국 기준 연·월·일·시·분으로 나눈다 */
export function toKst(date: Date): KstParts {
  const k = new Date(date.getTime() + KST_OFFSET_MS);
  return {
    year: k.getUTCFullYear(),
    month: k.getUTCMonth() + 1,
    day: k.getUTCDate(),
    hour: k.getUTCHours(),
    minute: k.getUTCMinutes(),
  };
}

/** 한국 기준 연·월·일·시·분을 실제 시각(Date)으로 바꾼다 */
export function fromKst(year: number, month: number, day: number, hour = 0, minute = 0): Date {
  return new Date(Date.UTC(year, month - 1, day, hour, minute) - KST_OFFSET_MS);
}

const pad = (n: number) => String(n).padStart(2, '0');

/** 한국 날짜 문자열 YYYY-MM-DD */
export function kstDateString(date: Date): string {
  const p = toKst(date);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

/** 기상청 API 형식 날짜 YYYYMMDD */
export function kstYmd(date: Date): string {
  const p = toKst(date);
  return `${p.year}${pad(p.month)}${pad(p.day)}`;
}

/** 두 한국 날짜 사이의 일 수 (to - from) */
export function daysBetweenKst(from: Date, to: Date): number {
  const a = toKst(from);
  const b = toKst(to);
  return Math.round((Date.UTC(b.year, b.month - 1, b.day) - Date.UTC(a.year, a.month - 1, a.day)) / 86400000);
}

/** 한국 날짜 기준 그 주 월요일 YYYY-MM-DD */
export function kstWeekStart(date: Date): string {
  const p = toKst(date);
  const d = new Date(Date.UTC(p.year, p.month - 1, p.day));
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}
