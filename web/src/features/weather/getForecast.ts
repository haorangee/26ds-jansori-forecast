// 격자별 예보를 캐시해서 가져온다. 같은 격자는 1시간 안에는 다시 부르지 않는다.
// (예보는 3시간마다 발표되므로 'hours' 프로필이면 충분하다)
import { cacheLife } from 'next/cache';
import { fetchForecast, type Forecast } from './kma';

export async function getForecast(nx: number, ny: number): Promise<Forecast> {
  'use cache';
  cacheLife('hours');
  return fetchForecast(nx, ny);
}

/** 화면에서 쓰기 편하게: 실패하면 null과 오류 메시지를 돌려준다 */
export async function tryGetForecast(nx: number, ny: number): Promise<{ forecast: Forecast | null; error: string | null }> {
  try {
    return { forecast: await getForecast(nx, ny), error: null };
  } catch (e) {
    return { forecast: null, error: e instanceof Error ? e.message : String(e) };
  }
}
