// 홈 화면 날씨 배너 (B가 만들고 A의 홈에서 쓴다).
// 실시간 예보를 읽으므로 쓰는 쪽에서 반드시 <Suspense>로 감싼다:
//   <Suspense fallback={<WeatherBannerSkeleton />}><WeatherBanner user={user} /></Suspense>
import { connection } from 'next/server';
import type { AppUser } from '@/features/dev/testUser';
import { findRegion, regionLabel } from '@/features/regions/regions';
import { tryGetForecast } from './getForecast';
import { weatherSummary } from './rules';

function SnowIcon() {
  return (
    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#B9C7E6" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <path d="M12 2v20M4.9 6l14.2 12M4.9 18L19.1 6" />
      <path d="M9.5 3.5L12 6l2.5-2.5M9.5 20.5L12 18l2.5 2.5" />
    </svg>
  );
}

export function WeatherBannerSkeleton() {
  return (
    <div className="card dark" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', borderRadius: 18, minHeight: 74 }}>
      <SnowIcon />
      <p style={{ fontSize: 15, color: '#C9D3EC' }}>오늘 날씨를 불러오는 중…</p>
    </div>
  );
}

export async function WeatherBanner({ user }: { user: AppUser }) {
  await connection();
  const region = findRegion(user.regionCode);
  if (!region) return null;

  const { forecast, error } = await tryGetForecast(region.nx, region.ny);
  if (!forecast) {
    return (
      <div className="card dark" style={{ padding: '14px 16px', borderRadius: 18 }}>
        <p style={{ fontSize: 13, color: '#C9D3EC' }}>{regionLabel(region)}</p>
        <p style={{ marginTop: 2, fontSize: 15, fontWeight: 700 }}>지금은 날씨를 불러올 수 없어요</p>
        {process.env.NODE_ENV !== 'production' && <p className="tiny" style={{ color: '#B9C7E6', marginTop: 4 }}>{error}</p>}
      </div>
    );
  }

  const s = weatherSummary(forecast, new Date());
  const shown = s.level !== 'none' ? (s.todayMin ?? s.nowTemp) : s.nowTemp;
  return (
    <div className="card dark" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', borderRadius: 18 }}>
      <SnowIcon />
      <div style={{ flex: 1 }}>
        <p style={{ fontSize: 13, color: '#C9D3EC' }}>{regionLabel(region)} · 오늘</p>
        <p style={{ marginTop: 1, fontSize: 17, fontWeight: 700 }}>{s.headline}</p>
      </div>
      <span style={{ fontSize: 30, fontWeight: 900, letterSpacing: -1 }}>{shown === null ? '-' : `${Math.round(shown)}°`}</span>
    </div>
  );
}
