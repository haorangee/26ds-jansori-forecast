// 내 정보 화면 숫자. 스탬프 = 오늘 카드 '했어요'(stamps) + 할 일 화면 체크(task_checks).
import { supabaseAdmin } from '@/lib/supabase/server';
import { kstDateString, toKst } from '@/lib/kst';

export interface ProfileStats {
  streak: number;        // 오늘(또는 어제)까지 이어진 날 수
  stamps: number;        // 전체 스탬프 (카드 + 할 일)
  monthDone: number;     // 이번 달 스탬프
  monthCards: number;    // 이번 달 받은 카드 (참고용)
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

  const [stampsRes, totalRes, cardsRes, billsRes, settingsRes, tasksRes] = await Promise.all([
    db.from('stamps').select('stamp_date').eq('user_id', userId).gte('stamp_date', since),
    db.from('stamps').select('id', { count: 'exact', head: true }).eq('user_id', userId),
    db.from('cards').select('id', { count: 'exact', head: true }).eq('user_id', userId).gte('card_date', monthStart),
    db.from('bills').select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('active', true),
    db.from('user_settings').select('notify_time').eq('user_id', userId).maybeSingle(),
    // 표가 아직 없으면(004 실행 전) 오류 → 0개로 본다
    db.from('task_checks').select('checked_at').eq('user_id', userId),
  ]);

  const cardDates = (stampsRes.data ?? []).map((r) => String(r.stamp_date));
  const taskDates = tasksRes.error ? [] : (tasksRes.data ?? []).map((r) => kstDateString(new Date(String(r.checked_at))));
  const all = [...cardDates, ...taskDates];
  const dates = [...new Set(all)];
  return {
    streak: computeStreak(dates, today),
    stamps: (totalRes.count ?? 0) + taskDates.length,
    monthDone: all.filter((d) => d >= monthStart).length,
    monthCards: cardsRes.count ?? 0,
    week: weekFlags(dates, today),
    billCount: billsRes.count ?? 0,
    notifyTime: settingsRes.data?.notify_time ? String(settingsRes.data.notify_time).slice(0, 5) : null,
  };
}
