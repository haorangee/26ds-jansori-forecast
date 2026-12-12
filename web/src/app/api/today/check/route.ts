// POST /api/today/check  { cardId, done }  → '했어요' 저장 (card_responses + stamps)
// done=false 면 되돌린다. 테스트 기간의 행동 완료율·연속 기록이 여기서 쌓인다.
import { NextRequest, NextResponse } from 'next/server';
import { getApiUser } from '@/features/dev/testUser';
import { supabaseAdmin } from '@/lib/supabase/server';

const UUID = /^[0-9a-f-]{36}$/i;

export async function POST(request: NextRequest) {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ ok: false, error: 'not_signed_in' }, { status: 401 });

  let body: { cardId?: unknown; done?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'bad_json' }, { status: 400 });
  }
  const cardId = typeof body.cardId === 'string' && UUID.test(body.cardId) ? body.cardId : null;
  if (!cardId) return NextResponse.json({ ok: false, error: 'bad_card' }, { status: 400 });
  const done = body.done !== false;

  const db = supabaseAdmin();
  const { data: card, error: cardErr } = await db
    .from('cards')
    .select('id, card_date')
    .eq('id', cardId)
    .eq('user_id', user.id)
    .maybeSingle();
  if (cardErr) return NextResponse.json({ ok: false, error: cardErr.message }, { status: 500 });
  if (!card) return NextResponse.json({ ok: false, error: 'not_found' }, { status: 404 });

  if (done) {
    const r = await db
      .from('card_responses')
      .upsert({ card_id: cardId, user_id: user.id, response: 'done', responded_at: new Date().toISOString() }, { onConflict: 'card_id' });
    if (r.error) return NextResponse.json({ ok: false, error: r.error.message }, { status: 500 });
    const st = await db
      .from('stamps')
      .upsert({ card_id: cardId, user_id: user.id, stamp_date: card.card_date }, { onConflict: 'card_id', ignoreDuplicates: true });
    if (st.error) return NextResponse.json({ ok: false, error: st.error.message }, { status: 500 });
  } else {
    await db.from('stamps').delete().eq('card_id', cardId).eq('user_id', user.id);
    await db.from('card_responses').delete().eq('card_id', cardId).eq('user_id', user.id);
  }
  return NextResponse.json({ ok: true, cardId, done });
}
