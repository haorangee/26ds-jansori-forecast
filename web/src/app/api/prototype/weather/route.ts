import { NextRequest, NextResponse } from 'next/server';
import { SEOUL_REGIONS } from '@/features/regions/regions';
import { tryGetForecast } from '@/features/weather/getForecast';
import { evaluateFreeze, hourlySeries, weatherSummary } from '@/features/weather/rules';

export async function GET(request: NextRequest) {
  const district = request.nextUrl.searchParams.get('district')?.trim();
  const districtRegions = SEOUL_REGIONS.filter((region) => region.gu === district);
  if (!district || districtRegions.length === 0) {
    return NextResponse.json({ error: '서울시 구 이름을 확인해 주세요.' }, { status: 400 });
  }
  if (!process.env.KMA_SERVICE_KEY?.trim()) {
    return NextResponse.json(
      { error: '기상청 API 키가 아직 없어요. web/.env.local에 KMA_SERVICE_KEY를 설정해 주세요.' },
      { status: 503 },
    );
  }

  // 구 안에서 가장 많이 쓰이는 기상청 격자를 대표 격자로 삼는다.
  const gridCounts = new Map<string, { nx: number; ny: number; count: number }>();
  for (const region of districtRegions) {
    const key = `${region.nx},${region.ny}`;
    const current = gridCounts.get(key);
    gridCounts.set(key, { nx: region.nx, ny: region.ny, count: (current?.count ?? 0) + 1 });
  }
  const grid = [...gridCounts.values()].sort((a, b) => b.count - a.count)[0];
  const { forecast, error } = await tryGetForecast(grid.nx, grid.ny);
  if (!forecast) {
    const message = error?.includes('SERVICE_KEY_IS_NOT_REGISTERED_ERROR')
      ? '기상청 키를 인증하지 못했어요. 기상청 단기예보 조회서비스 활용신청 상태와 일반 인증키(Decoding)를 확인해 주세요.'
      : error ?? '기상청 예보를 불러오지 못했어요.';
    return NextResponse.json({ error: message }, { status: 502 });
  }

  const now = new Date();
  const freeze = evaluateFreeze(forecast, now);
  const summary = weatherSummary(forecast, now);
  const hourly = hourlySeries(forecast, now).slice(0, 6).map((item) => ({ time: item.hour, tmp: item.tmp }));

  return NextResponse.json({
    district,
    level: freeze.level,
    subZeroHours: freeze.subZeroHours,
    headline: summary.headline,
    hourly,
  });
}
