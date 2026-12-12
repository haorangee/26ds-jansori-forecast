// GET /api/today  → 오늘 카드 3개 (없으면 만들어 저장)
// 개발 환경에서만: GET /api/today?reset=1 → 오늘 카드를 지우고 다시 만든다
import { NextRequest, NextResponse } from 'next/server';
import { getApiUser } from '@/features/dev/testUser';
import { getTodayCards, resetTodayCards } from '@/features/today/service';

export async function GET(request: NextRequest) {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ ok: false, error: 'not_signed_in' }, { status: 401 });
  if (!user.onboarded) return NextResponse.json({ ok: false, error: 'onboarding_required' }, { status: 409 });
  const reset = request.nextUrl.searchParams.get('reset') === '1' && process.env.NODE_ENV !== 'production';
  try {
    if (reset) await resetTodayCards(user);
    const today = await getTodayCards(user);
    return NextResponse.json({ ok: true, ...today }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
