// 할 일 화면(이번 주 할 일) 체크를 서버에 저장한다. 체크 1개 = 스탬프 1개.
// GET  /api/tasks                    → { weekStart, checks: ['물 6잔 마시기', ...] }
// POST /api/tasks { taskKey, done }  → 체크 / 체크 취소
import { NextRequest, NextResponse } from 'next/server';
import { getOptionalUser } from '@/features/dev/testUser';
import { supabaseAdmin } from '@/lib/supabase/server';
import { kstWeekStart } from '@/lib/kst';

const noStore = { 'Cache-Control': 'no-store' };

export async function GET() {
  const user = await getOptionalUser();
  if (!user) return NextResponse.json({ ok: false, error: 'not_signed_in' }, { status: 401 });
  const weekStart = kstWeekStart(new Date());
  const { data, error } = await supabaseAdmin()
    .from('task_checks')
    .select('task_key')
    .eq('user_id', user.id)
    .eq('week_start', weekStart);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, weekStart, checks: (data ?? []).map((r) => r.task_key as string) }, { headers: noStore });
}

export async function POST(request: NextRequest) {
  const user = await getOptionalUser();
  if (!user) return NextResponse.json({ ok: false, error: 'not_signed_in' }, { status: 401 });
  let body: { taskKey?: unknown; done?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'bad_json' }, { status: 400 });
  }
  const taskKey = typeof body.taskKey === 'string' ? body.taskKey.trim().slice(0, 60) : '';
  if (!taskKey) return NextResponse.json({ ok: false, error: 'bad_task' }, { status: 400 });
  const done = body.done !== false;
  const weekStart = kstWeekStart(new Date());
  const db = supabaseAdmin();
  const res = done
    ? await db.from('task_checks').upsert({ user_id: user.id, week_start: weekStart, task_key: taskKey }, { onConflict: 'user_id,week_start,task_key', ignoreDuplicates: true })
    : await db.from('task_checks').delete().eq('user_id', user.id).eq('week_start', weekStart).eq('task_key', taskKey);
  if (res.error) return NextResponse.json({ ok: false, error: res.error.message }, { status: 500 });
  return NextResponse.json({ ok: true, taskKey, done });
}
