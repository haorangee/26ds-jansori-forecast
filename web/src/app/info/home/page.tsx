// 주 · 날씨와 집 (B)
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { connection } from 'next/server';
import { BackLink } from '@/components/BackLink';
import { BottomNav } from '@/components/BottomNav';
import { getCurrentUser } from '@/features/dev/testUser';
import { findRegion } from '@/features/regions/regions';
import { tryGetForecast } from '@/features/weather/getForecast';
import { evaluateFreeze, hourlySeries, weatherCards, weatherSummary, type Level } from '@/features/weather/rules';
import { getGuide } from '@/features/guides/fallback';
import { GuideTabs } from '@/features/guides/GuideTabs';
import { toKst } from '@/lib/kst';

export const metadata: Metadata = { title: '주 · 날씨와 집 | 잔소리 예보' };

const LEVEL_PILL: Record<Level, string> = {
  high: '동파 위험 높음',
  warning: '동파 주의',
  notice: '날씨 주의',
  none: '오늘은 무난해요',
};

function WeatherSkeleton() {
  return (
    <section className="card dark lg" style={{ padding: '18px 20px', minHeight: 220 }}>
      <p style={{ color: '#C9D3EC' }}>예보를 불러오는 중…</p>
    </section>
  );
}

async function WeatherAndGuide() {
  await connection();
  const user = await getCurrentUser();
  const region = findRegion(user.regionCode);
  if (!region) return <p className="sub">사는 동네가 아직 설정되지 않았어요.</p>;

  const { forecast, error } = await tryGetForecast(region.nx, region.ny);
  if (!forecast) {
    return (
      <section className="card lg">
        <h2 className="h2">예보를 불러오지 못했어요</h2>
        <p className="sub" style={{ marginTop: 6 }}>잠시 뒤 다시 열어 주세요.</p>
        {process.env.NODE_ENV !== 'production' && <p className="tiny" style={{ marginTop: 6 }}>{error}</p>}
      </section>
    );
  }

  const now = new Date();
  const freeze = evaluateFreeze(forecast, now);
  const summary = weatherSummary(forecast, now);
  const series = hourlySeries(forecast, now);
  const maxAbs = Math.max(1, ...series.map((s) => Math.abs(s.tmp ?? 0)));
  const top = weatherCards(forecast, now).sort((a, b) => b.priority - a.priority)[0];
  // 위험·가벼운 카드가 없는 날에는 계절에 맞는 가이드를 보여준다 (겨울: 한파, 여름: 폭염, 봄·가을: 없음)
  const month = toKst(now).month;
  const seasonal = month >= 11 || month <= 3 ? 'cold-wave' : month >= 6 && month <= 9 ? 'heat-wave' : null;
  const guideSlug = top?.guideSlug ?? seasonal;
  const guide = guideSlug ? await getGuide(guideSlug) : null;

  const title =
    freeze.level !== 'none'
      ? [`영하가 ${freeze.subZeroHours}시간 이어져요`, '수도 계량기를 감싸 주세요']
      : [summary.headline];

  return (
    <>
      <section className="card dark lg" aria-labelledby="fz" style={{ padding: '18px 20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span className="pill red" style={summary.level === 'none' ? { background: '#DDE3F0', color: '#2E3A63' } : undefined}>
            {LEVEL_PILL[summary.level]}
          </span>
          <span style={{ fontSize: 12, color: '#B9C7E6' }}>{region.dong} · 기상청 단기예보</span>
        </div>
        <h2 id="fz" style={{ marginTop: 10, fontSize: 20, lineHeight: 1.35, fontWeight: 900, letterSpacing: '-.6px' }}>
          {title.map((t, i) => (
            <span key={t}>{i > 0 && <br />}{t}</span>
          ))}
        </h2>
        <div aria-label="시간별 기온" style={{ marginTop: 16, display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: 6, alignItems: 'end', height: 92 }}>
          {series.map((s, i) => (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
              <span style={{ fontSize: 12, fontWeight: 700 }}>{s.tmp === null ? '-' : `${s.tmp}°`}</span>
              <div style={{ width: '100%', borderRadius: 8, background: (s.tmp ?? 0) < 0 ? '#8EA3CF' : '#E8B98A', height: Math.round((Math.abs(s.tmp ?? 0) / maxAbs) * 48) + 6 }} />
              <span style={{ fontSize: 11, color: '#B9C7E6' }}>{String(s.hour).padStart(2, '0')}시</span>
            </div>
          ))}
        </div>
      </section>
      {guide && <GuideTabs guide={guide} />}
    </>
  );
}

export default function HomeInfoPage() {
  return (
    <main className="app has-nav">
      <div className="page">
        <div className="title-row">
          <BackLink href="/info" label="정보로" />
          <h1 className="h1-sm">주 · 날씨와 집</h1>
        </div>

        <Suspense fallback={<WeatherSkeleton />}>
          <WeatherAndGuide />
        </Suspense>

        <Link className="card soft" href="/prototype/profile.html" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', borderRadius: 18, textDecoration: 'none' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2E3A63" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="4" y="5" width="16" height="15" rx="3" />
            <path d="M8 3v4M16 3v4M4 10h16" />
          </svg>
          <span style={{ flex: 1, fontSize: 15, fontWeight: 700 }}>공과금 날짜 등록하고 알림 받기</span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2E3A63" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </Link>
      </div>
      <BottomNav />
    </main>
  );
}
