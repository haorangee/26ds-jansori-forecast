// GET /api/today  → 오늘 카드 3개 (없으면 만들어 저장)
// 개발 환경에서만: GET /api/today?reset=1 → 오늘 카드를 지우고 다시 만든다
import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/features/dev/testUser';
import { getTodayCards, resetTodayCards } from '@/features/today/service';

export async function GET(request: NextRequest) {
  const reset = request.nextUrl.searchParams.get('reset') === '1';
  const user = await getCurrentUser();
  try {
    if (reset) await resetTodayCards(user);
    const today = await getTodayCards(user);
    return NextResponse.json({ ok: true, ...today });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
