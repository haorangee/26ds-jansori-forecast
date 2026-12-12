// 정보 보러가기 · 의식주 허브 (B)
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { connection } from 'next/server';
import { BackLink } from '@/components/BackLink';
import { BottomNav } from '@/components/BottomNav';
import { getCurrentUser } from '@/features/dev/testUser';
import { checkupInfo } from '@/features/health/checkup';
import { findRegion } from '@/features/regions/regions';
import { tryGetForecast } from '@/features/weather/getForecast';
import { evaluateFreeze } from '@/features/weather/rules';

export const metadata: Metadata = { title: '정보 보러가기 | 잔소리 예보' };

/** 의: 검진 D-day 배지 */
async function HealthBadge() {
  await connection();
  const user = await getCurrentUser();
  if (!user.birthYear) return null;
  const info = checkupInfo(user.birthYear, user.gender, new Date());
  if (!info.eligibleThisYear) return <span className="pill white" style={{ fontSize: 12, padding: '5px 10px' }}>다음 검진 {info.nextYear}년</span>;
  return <span className="pill red">D-{info.dday} 검진 마감</span>;
}

/** 주: 오늘 밤 최저기온 배지 */
async function HomeBadge() {
  await connection();
  const user = await getCurrentUser();
  const region = findRegion(user.regionCode);
  if (!region) return null;
  const { forecast } = await tryGetForecast(region.nx, region.ny);
  if (!forecast) return null;
  const { minTemp } = evaluateFreeze(forecast, new Date());
  if (minTemp === null) return null;
  return (
    <span className="pill" style={{ background: '#1F2847', color: '#FFFFFF', fontSize: 12, padding: '5px 10px' }}>
      최저 {Math.round(minTemp)}°
    </span>
  );
}

export default function InfoPage() {
  return (
    <main className="app has-nav">
      <div className="page">
        <BackLink href="/prototype/home.html" label="홈으로" />
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 900, letterSpacing: -1 }}>정보 보러가기</h1>
          <p className="sub" style={{ marginTop: 4 }}>혼자 사는 일상에 필요한 것만 골랐어요</p>
        </div>

        <Link className="tile white" href="/info/health">
          <div className="tile-head">
            <span className="big">의</span>
            <Suspense fallback={null}>
              <HealthBadge />
            </Suspense>
          </div>
          <div>
            <p style={{ fontSize: 17, fontWeight: 900 }}>건강</p>
            <p className="sub" style={{ marginTop: 2 }}>건강검진 안내 · 오늘의 홈트</p>
          </div>
        </Link>

        {/* 식 상세 화면(/info/food)은 A 담당 */}
        <Link className="tile dark" href="/info/food">
          <div className="tile-head">
            <span className="big">식</span>
            <span className="pill" style={{ background: '#46548A', color: '#FFFFFF', fontSize: 12, padding: '5px 10px' }}>1km 안</span>
          </div>
          <div>
            <p style={{ fontSize: 17, fontWeight: 900 }}>동네 밥집</p>
            <p style={{ marginTop: 2, fontSize: 14, color: '#C9D3EC' }}>착한가격가게 · 지역 가게 응원</p>
          </div>
        </Link>

        <Link className="tile sky" href="/info/home">
          <div className="tile-head">
            <span className="big">주</span>
            <Suspense fallback={null}>
              <HomeBadge />
            </Suspense>
          </div>
          <div>
            <p style={{ fontSize: 17, fontWeight: 900 }}>날씨와 집</p>
            <p style={{ marginTop: 2, fontSize: 14, color: '#26305A' }}>한파 · 동파 · 폭염 · 공과금</p>
          </div>
        </Link>
      </div>
      <BottomNav />
    </main>
  );
}
