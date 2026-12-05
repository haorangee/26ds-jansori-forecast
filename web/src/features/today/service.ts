// 오늘 카드 서비스 (B). A의 홈 화면과 /api/today 가 같이 쓴다.
//
// 규칙: 하루에 한 번만 고른다.
//  - 오늘(한국 날짜) 저장된 카드가 있으면 그대로 돌려준다. → 하루 동안 카드가 바뀌지 않아 체크 기록이 안정적이다.
//  - 없으면 의·식·주 초안을 모아 3개를 고르고 cards 테이블에 저장한 뒤 돌려준다.
// cards 테이블이 곧 '노출 기록'이라, 나중에 개인화 학습 데이터로 쓴다.
import type { Card, CardDraft } from './card';
import { selectTodayCards } from './select';
import { bCardDrafts } from './bCards';
import { foodCardDrafts } from './foodCards';
import type { AppUser } from '@/features/dev/testUser';
import { findRegion } from '@/features/regions/regions';
import { tryGetForecast } from '@/features/weather/getForecast';
import { guideIdsBySlug } from '@/features/guides/fallback';
import { supabaseAdmin } from '@/lib/supabase/server';
import { kstDateString } from '@/lib/kst';

const CARD_COLUMNS = 'id, user_id, card_date, category, topic_key, title, body, action_label, guide_id, priority, position, context, card_responses(response)';

interface CardRow {
  id: string;
  user_id: string;
  card_date: string;
  category: Card['category'];
  topic_key: Card['topicKey'];
  title: string;
  body: string | null;
  action_label: string | null;
  guide_id: string | null;
  priority: number;
  position: number | null;
  context: Record<string, unknown> | null;
  card_responses: { response: 'done' | 'later' | 'skip' }[] | { response: 'done' | 'later' | 'skip' } | null;
}

function toCard(r: CardRow): Card {
  const resp = Array.isArray(r.card_responses) ? r.card_responses[0] : r.card_responses;
  return {
    id: r.id,
    userId: r.user_id,
    cardDate: r.card_date,
    category: r.category,
    topicKey: r.topic_key,
    title: r.title,
    body: r.body ?? undefined,
    actionLabel: r.action_label ?? undefined,
    guideId: r.guide_id,
    priority: r.priority,
    position: (r.position as Card['position']) ?? null,
    context: r.context ?? undefined,
    response: resp?.response ?? null,
  };
}

/** 오늘 카드 초안 모으기 (저장 전). 테스트·확인용으로도 쓴다 */
export async function collectDrafts(user: AppUser, now: Date): Promise<CardDraft[]> {
  const region = findRegion(user.regionCode);
  const forecast = region ? (await tryGetForecast(region.nx, region.ny)).forecast : null;
  const [food] = await Promise.all([foodCardDrafts(user, now)]);
  return [...bCardDrafts(user, forecast, now), ...food];
}

/**
 * 오늘 카드 3개. 이미 있으면 읽고, 없으면 만들어 저장한다.
 * 서버에서만 부른다 (서버 컴포넌트는 <Suspense> 안에서, connection() 이후에).
 */
export async function getTodayCards(user: AppUser, now = new Date()): Promise<{ date: string; cards: Card[]; created: boolean }> {
  const db = supabaseAdmin();
  const date = kstDateString(now);

  const existing = await db
    .from('cards')
    .select(CARD_COLUMNS)
    .eq('user_id', user.id)
    .eq('card_date', date)
    .not('position', 'is', null)
    .order('position');
  if (existing.error) throw new Error(`오늘 카드 조회 실패: ${existing.error.message}`);
  if (existing.data.length > 0) {
    return { date, cards: (existing.data as unknown as CardRow[]).map(toCard), created: false };
  }

  const picked = selectTodayCards(await collectDrafts(user, now));
  if (picked.length === 0) return { date, cards: [], created: false };

  const guideIds = await guideIdsBySlug(picked.flatMap((c) => (c.guideSlug ? [c.guideSlug] : [])));
  const rows = picked.map((c, i) => ({
    user_id: user.id,
    card_date: date,
    category: c.category,
    topic_key: c.topicKey,
    title: c.title,
    body: c.body ?? null,
    action_label: c.actionLabel ?? null,
    guide_id: c.guideSlug ? guideIds.get(c.guideSlug) ?? null : null,
    priority: c.priority,
    position: i + 1,
    context: c.context ?? {},
    shown_at: now.toISOString(),
  }));

  // 같은 날·같은 주제가 이미 있으면(동시에 두 번 열린 경우 등) 덮어쓰지 않고 기존 것을 쓴다
  const inserted = await db
    .from('cards')
    .upsert(rows, { onConflict: 'user_id,card_date,topic_key', ignoreDuplicates: true })
    .select(CARD_COLUMNS);
  if (inserted.error) throw new Error(`오늘 카드 저장 실패: ${inserted.error.message}`);

  // upsert가 무시한 줄까지 포함해 다시 읽어서 position 순서로 돌려준다
  const again = await db
    .from('cards')
    .select(CARD_COLUMNS)
    .eq('user_id', user.id)
    .eq('card_date', date)
    .not('position', 'is', null)
    .order('position');
  if (again.error) throw new Error(`오늘 카드 조회 실패: ${again.error.message}`);
  return { date, cards: (again.data as unknown as CardRow[]).map(toCard), created: true };
}

/** 개발용: 오늘 카드를 지우고 다시 만들게 한다 (응답이 달린 카드는 card_responses와 함께 지워진다) */
export async function resetTodayCards(user: AppUser, now = new Date()): Promise<void> {
  if (process.env.NODE_ENV === 'production') return;
  await supabaseAdmin().from('cards').delete().eq('user_id', user.id).eq('card_date', kstDateString(now));
}
