// 의 · 지금 문 연 약국 (B)
// 데이터: 국립중앙의료원 전국 약국 정보 조회 서비스. 위치가 있으면 주변, 없으면 내 구 전체.
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { connection } from 'next/server';
import { BackLink } from '@/components/BackLink';
import { BottomNav } from '@/components/BottomNav';
import { getCurrentUser } from '@/features/dev/testUser';
import { findRegion } from '@/features/regions/regions';
import { pharmaciesInGu, pharmaciesNear, type PharmacyResult, type PharmacyRow } from '@/features/pharmacy/service';
import { formatClock } from '@/features/pharmacy/hours';
import { kstMinutes } from '@/features/pharmacy/holidays';
import { LocateMe } from './LocateMe';

export const metadata: Metadata = { title: '지금 문 연 약국 | 잔소리 예보' };

type Search = Promise<{ lat?: string; lon?: string }>;

const STATUS_STYLE: Record<PharmacyRow['status'], { bg: string; fg: string }> = {
  open: { bg: '#E3F4EA', fg: '#1F6B45' },
  closing: { bg: '#FFF1E4', fg: '#9A4A0F' },
  later: { bg: '#EEF1F7', fg: '#4C5A85' },
  closed: { bg: '#EEF1F7', fg: '#8792B0' },
};

function distanceText(km: number | null): string | null {
  if (km === null || Number.isNaN(km)) return null;
  return km < 1 ? `${Math.round(km * 100) * 10}m` : `${km.toFixed(1)}km`;
}

function Row({ p }: { p: PharmacyRow }) {
  const st = STATUS_STYLE[p.status];
  const dist = distanceText(p.distanceKm);
  const dim = p.status === 'closed';
  return (
    <li className="card" style={{ listStyle: 'none', padding: '14px 16px', opacity: dim ? 0.75 : 1 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ minWidth: 0 }}>
          <p style={{ fontSize: 16, fontWeight: 800 }}>{p.name}</p>
          <p className="tiny" style={{ marginTop: 3, lineHeight: 1.5 }}>
            {dist && <strong style={{ color: '#2E3A63' }}>{dist} · </strong>}
            {p.addr}
          </p>
        </div>
        <span style={{ flexShrink: 0, fontSize: 12, fontWeight: 800, padding: '5px 9px', borderRadius: 999, background: st.bg, color: st.fg }}>
          {p.label}
        </span>
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
        {p.tel && (
          <a className="btn md outline" href={`tel:${p.tel}`} style={{ flex: 1, height: 40, fontSize: 14 }}>
            전화 {p.tel}
          </a>
        )}
        <a className="btn md outline" href={p.mapUrl} target="_blank" rel="noopener noreferrer" style={{ flex: '0 0 76px', height: 40, fontSize: 14 }}>
          지도
        </a>
      </div>
    </li>
  );
}

async function PharmacyList({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  await connection();
  const now = new Date();
  const lat = Number(sp.lat);
  const lon = Number(sp.lon);
  const hasCoords = Number.isFinite(lat) && Number.isFinite(lon) && lat > 33 && lat < 39 && lon > 124 && lon < 132;

  let result: PharmacyResult;
  try {
    if (hasCoords) {
      result = await pharmaciesNear(lat, lon, now);
    } else {
      const user = await getCurrentUser();
      const gu = findRegion(user.regionCode)?.gu ?? '성북구';
      result = await pharmaciesInGu(gu, now);
    }
  } catch (e) {
    return (
      <section className="card lg">
        <h2 className="h2">약국 정보를 불러오지 못했어요</h2>
        <p className="sub" style={{ marginTop: 6 }}>잠시 후 다시 시도해 주세요.</p>
        {process.env.NODE_ENV !== 'production' && <p className="tiny" style={{ marginTop: 8 }}>{String(e)}</p>}
      </section>
    );
  }

  const active = result.rows.filter((r) => r.status === 'open' || r.status === 'closing');
  const rest = result.rows.filter((r) => r.status === 'later' || r.status === 'closed');
  const where = result.basis === 'location' ? '내 주변' : `${result.gu ?? '우리 동네'}`;

  return (
    <>
      <section className="card dark lg" style={{ padding: '18px 20px' }}>
        <p style={{ fontSize: 13, fontWeight: 700, color: '#B9C7E6' }}>
          {formatClock(kstMinutes(now))} 기준{result.holiday ? ' · 공휴일 영업시간' : ''}
        </p>
        <h2 style={{ marginTop: 4, fontSize: 22, fontWeight: 900, letterSpacing: '-.6px' }}>
          {active.length > 0 ? `${where}에 문 연 약국 ${active.length}곳` : `${where}에 지금 문 연 약국이 없어요`}
        </h2>
        <p style={{ marginTop: 4, fontSize: 13, color: '#DDE3F0' }}>
          {result.basis === 'location' ? `가까운 약국 ${result.rows.length}곳을 확인했어요` : `${where} 약국 ${result.rows.length}곳을 확인했어요`}
        </p>
        {active.length === 0 && (
          <p style={{ marginTop: 6, fontSize: 13, color: '#DDE3F0' }}>급하면 응급실이나 119 상담(119)을 이용하세요.</p>
        )}
      </section>

      {active.length > 0 && (
        <ul style={{ display: 'grid', gap: 10, padding: 0, margin: 0 }}>
          {active.map((p) => <Row key={p.hpid} p={p} />)}
        </ul>
      )}

      {rest.length > 0 && (
        <details className="card soft" style={{ padding: '12px 16px' }}>
          <summary style={{ cursor: 'pointer', fontSize: 14, fontWeight: 700 }}>지금 닫은 약국 {rest.length}곳 보기</summary>
          <ul style={{ display: 'grid', gap: 10, padding: 0, margin: '12px 0 0' }}>
            {rest.map((p) => <Row key={p.hpid} p={p} />)}
          </ul>
        </details>
      )}

      <p className="tiny" style={{ lineHeight: 1.6 }}>
        영업시간은 약국 사정으로 바뀔 수 있어요. 방문 전에 전화로 확인하세요.
        <br />
        출처: 국립중앙의료원 전국 약국 정보 (공공데이터포털)
      </p>
    </>
  );
}

function ListSkeleton() {
  return (
    <section className="card dark lg" style={{ minHeight: 90 }}>
      <p style={{ color: '#B9C7E6', fontSize: 14 }}>근처 약국을 찾는 중…</p>
    </section>
  );
}

export default function PharmacyPage({ searchParams }: { searchParams: Search }) {
  return (
    <main className="app has-nav">
      <div className="page">
        <div className="title-row">
          <BackLink href="/info/health" label="건강으로" />
          <h1 className="h1-sm">지금 문 연 약국</h1>
        </div>
        <Suspense fallback={null}>
          <LocateMe />
        </Suspense>
        <Suspense fallback={<ListSkeleton />}>
          <PharmacyList searchParams={searchParams} />
        </Suspense>
      </div>
      <BottomNav />
    </main>
  );
}
