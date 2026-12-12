// 내 정보 화면 숫자: 스탬프(stamps)와 오늘 카드(cards)로 계산한다.
import { supabaseAdmin } from '@/lib/supabase/server';
import { kstDateString, toKst } from '@/lib/kst';

export interface ProfileStats {
  streak: number;        // 오늘(또는 어제)까지 이어진 날 수
  stamps: number;        // 전체 스탬프
  monthDone: number;     // 이번 달 스탬프
  monthCards: number;    // 이번 달 받은 카드
  week: boolean[];       // 이번 주 월~일 스탬프 여부
  billCount: number;
  notifyTime: string | null; // "20:00"
}

const DAY = 86400000;
const dateOnly = (s: string) => new Date(`${s}T00:00:00Z`).getTime();

/** 순수 계산 (테스트용으로 분리) */
export function computeStreak(stampDates: string[], today: string): number {
  const set = new Set(stampDates);
  let cur = dateOnly(today);
  if (!set.has(today)) cur -= DAY; // 오늘 아직 안 했으면 어제부터 센다
  let n = 0;
  while (set.has(new Date(cur).toISOString().slice(0, 10))) {
    n++;
    cur -= DAY;
  }
  return n;
}

export function weekFlags(stampDates: string[], today: string): boolean[] {
  const set = new Set(stampDates);
  const t = dateOnly(today);
  const wd = (new Date(t).getUTCDay() + 6) % 7; // 월=0
  const monday = t - wd * DAY;
  return Array.from({ length: 7 }, (_, i) => set.has(new Date(monday + i * DAY).toISOString().slice(0, 10)));
}

export async function getProfileStats(userId: string, now = new Date()): Promise<ProfileStats> {
  const db = supabaseAdmin();
  const today = kstDateString(now);
  const k = toKst(now);
  const monthStart = `${k.year}-${String(k.month).padStart(2, '0')}-01`;
  const since = new Date(dateOnly(today) - 120 * DAY).toISOString().slice(0, 10);

  const [stampsRes, totalRes, cardsRes, billsRes, settingsRes] = await Promise.all([
    db.from('stamps').select('stamp_date').eq('user_id', userId).gte('stamp_date', since),
    db.from('stamps').select('id', { count: 'exact', head: true }).eq('user_id', userId),
    db.from('cards').select('id', { count: 'exact', head: true }).eq('user_id', userId).gte('card_date', monthStart),
    db.from('bills').select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('active', true),
    db.from('user_settings').select('notify_time').eq('user_id', userId).maybeSingle(),
  ]);

  const dates = [...new Set((stampsRes.data ?? []).map((r) => String(r.stamp_date)))];
  return {
    streak: computeStreak(dates, today),
    stamps: totalRes.count ?? 0,
    monthDone: dates.filter((d) => d >= monthStart).length,
    monthCards: cardsRes.count ?? 0,
    week: weekFlags(dates, today),
    billCount: billsRes.count ?? 0,
    notifyTime: settingsRes.data?.notify_time ? String(settingsRes.data.notify_time).slice(0, 5) : null,
  };
}
