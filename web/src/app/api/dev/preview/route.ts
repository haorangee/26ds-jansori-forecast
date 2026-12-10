// 개발 확인용 API: DB 없이 날씨·건강 규칙 결과를 한 번에 돌려준다.
// GET /api/dev/preview?nx=61&ny=127&birthYear=2004&gender=female&mode=live|sample-cold|sample-mild
// 배포(production)에서는 404를 돌려준다.
import { NextRequest, NextResponse } from 'next/server';
import { fetchForecast, type Forecast } from '@/features/weather/kma';
import { evaluateFreeze, hourlySeries, weatherCards, weatherSummary } from '@/features/weather/rules';
import { checkupCard, checkupInfo, homeTrainingCard, type Gender } from '@/features/health/checkup';
import { selectTodayCards } from '@/features/today/select';
import type { CardDraft } from '@/features/today/card';

/** 키가 동작하기 전에 규칙을 보려고 만드는 가짜 예보 (지금부터 48시간) */
function sampleForecast(nx: number, ny: number, now: Date, cold: boolean): Forecast {
  const start = Math.ceil(now.getTime() / 3600_000) * 3600_000;
  const hourly = Array.from({ length: 48 }, (_, i) => {
    const at = new Date(start + i * 3600_000);
    const kstHour = (at.getUTCHours() + 9) % 24;
    // 새벽 6시에 가장 춥고 오후 3시에 가장 따뜻한 하루 곡선
    const wave = Math.cos(((kstHour - 15) / 24) * 2 * Math.PI);
    const tmp = cold ? Math.round(-5 + 5 * wave) : Math.round(8 + 5 * wave);
    return { fcstAt: at, tmp };
  });
  const day = (offset: number) => {
    const d = new Date(now.getTime() + 9 * 3600_000 + offset * 86400_000);
    return `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
  };
  const daily = [0, 1, 2].map((o) => ({ date: day(o), tmn: cold ? -13 : 3, tmx: cold ? 0 : 13 }));
  return { nx, ny, baseAt: now, hourly, daily };
}

export async function GET(request: NextRequest) {
  if (process.env.NODE_ENV === 'production') return new NextResponse('Not found', { status: 404 });

  const q = request.nextUrl.searchParams;
  const nx = Number(q.get('nx') ?? 61);
  const ny = Number(q.get('ny') ?? 127);
  const birthYear = q.get('birthYear') ? Number(q.get('birthYear')) : null;
  const gender = (q.get('gender') || null) as Gender;
  const mode = q.get('mode') ?? 'live';
  const now = new Date();

  let forecast: Forecast;
  let error: string | null = null;
  try {
    forecast = mode === 'live' ? await fetchForecast(nx, ny, now) : sampleForecast(nx, ny, now, mode === 'sample-cold');
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ ok: false, mode, error }, { status: 200 });
  }

  const summary = weatherSummary(forecast, now);
  const homeCards = weatherCards(forecast, now);
  const checkup = birthYear ? checkupInfo(birthYear, gender, now) : null;
  const healthCards = [checkupCard(birthYear, gender, now), homeTrainingCard(summary.level !== 'none')].filter(
    (c): c is CardDraft => c !== null,
  );
  // 식 카드는 A 담당이라 자리만 채우는 가짜 카드
  const foodPlaceholder: CardDraft = {
    category: 'food', topicKey: 'good_price_store', title: '(A 담당) 착한가격가게 미션', body: '식 카드는 A가 연결해요', priority: 30,
  };

  return NextResponse.json({
    ok: true,
    mode,
    grid: { nx, ny },
    baseAt: forecast.baseAt,
    hourlyCount: forecast.hourly.length,
    summary,
    freeze: evaluateFreeze(forecast, now),
    series: hourlySeries(forecast, now),
    daily: forecast.daily,
    cards: { home: homeCards, health: healthCards },
    checkup,
    today: selectTodayCards([...homeCards, ...healthCards, foodPlaceholder]),
  });
}
