// 의 · 건강 (B)
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { connection } from 'next/server';
import Link from 'next/link';
import { BackLink } from '@/components/BackLink';
import { BottomNav } from '@/components/BottomNav';
import { DoneButton } from '@/components/DoneButton';
import { getCurrentUser } from '@/features/dev/testUser';
import { checkupInfo, NHIS_URL } from '@/features/health/checkup';
import { getGuide } from '@/features/guides/fallback';

export const metadata: Metadata = { title: '의 · 건강 | 잔소리 예보' };

function CheckupSkeleton() {
  return (
    <section className="card lg" style={{ minHeight: 260 }}>
      <p className="sub">건강검진 정보를 확인하는 중…</p>
    </section>
  );
}

async function CheckupSection() {
  await connection();
  const user = await getCurrentUser();
  if (!user.birthYear) {
    return (
      <section className="card lg">
        <h2 className="h2">태어난 해를 알려주면 검진 대상 연도를 챙겨 드려요</h2>
      </section>
    );
  }

  const info = checkupInfo(user.birthYear, user.gender, new Date());
  const headline = info.eligibleThisYear
    ? [user.name ? `${user.name}님은 올해` : '올해 나는', '검진 대상이에요']
    : [user.name ? `${user.name}님의 다음 검진은` : '나의 다음 검진은', `${info.nextYear}년이에요`];

  return (
    <section className="card lg" aria-labelledby="hc">
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <p style={{ fontSize: 13, fontWeight: 700, color: '#4C5A85' }}>국가 일반건강검진</p>
          <h2 id="hc" style={{ marginTop: 4, fontSize: 22, lineHeight: 1.3, fontWeight: 900, letterSpacing: '-.6px' }}>
            {headline[0]}
            <br />
            {headline[1]}
          </h2>
        </div>
        {info.eligibleThisYear && (
          <div style={{ textAlign: 'center', padding: '10px 12px', borderRadius: 16, background: '#FFE8E3' }}>
            <p style={{ fontSize: 12, fontWeight: 700, color: '#9B2C17' }}>마감까지</p>
            <p style={{ fontSize: 24, fontWeight: 900, color: '#7E2412', letterSpacing: -1 }}>D-{info.dday}</p>
          </div>
        )}
      </div>

      <div className="grid-2" style={{ marginTop: 16 }}>
        <div style={{ padding: 12, borderRadius: 14, background: '#F3F5FA' }}>
          <p style={{ fontSize: 12, color: '#4C5A85' }}>대상</p>
          <p style={{ marginTop: 2, fontSize: 15, fontWeight: 700 }}>{info.parity}년생 ({user.birthYear}년생)</p>
        </div>
        <div style={{ padding: 12, borderRadius: 14, background: '#F3F5FA' }}>
          <p style={{ fontSize: 12, color: '#4C5A85' }}>{info.eligibleThisYear ? '기한' : '다음 대상'}</p>
          <p style={{ marginTop: 2, fontSize: 15, fontWeight: 700 }}>{info.eligibleThisYear ? '12월 31일까지' : `${info.nextYear}년 1월~12월`}</p>
        </div>
      </div>

      <p style={{ marginTop: 14, fontSize: 13, lineHeight: 1.6, color: '#4C5A85' }}>
        일반검진은 본인 부담이 없어요.{info.eligibleThisYear ? ' 연말엔 예약이 몰리니 이번 주에 잡아두세요.' : ''}
        {info.cervicalScreening ? ' 자궁경부암 검진도 같은 주기로 받을 수 있어요.' : ''} 정확한 대상 여부는 공단에서 확인해요.
      </p>
      <a className="btn md" href={NHIS_URL} target="_blank" rel="noopener noreferrer" style={{ marginTop: 14 }}>
        건강보험공단에서 대상 조회
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M7 17L17 7M9 7h8v8" />
        </svg>
      </a>
    </section>
  );
}

async function HomeTraining() {
  const guide = await getGuide('home-training');
  if (!guide) return null;
  return (
    <section className="card lg" aria-labelledby="ht" style={{ padding: '18px 20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h2 id="ht" className="h2">{guide.title}</h2>
        <span className="tag" style={{ fontSize: 12, padding: '4px 9px', borderRadius: 999 }}>도구 없이</span>
      </div>
      <ol className="steps">
        {guide.prepareSteps.map((s, i) => (
          <li key={s} style={{ alignItems: 'center' }}>
            <span className="num">{i + 1}</span>
            <span style={{ flex: 1, fontSize: 15, fontWeight: 500 }}>{s}</span>
          </li>
        ))}
      </ol>
      <p className="tiny" style={{ marginTop: 10 }}>{guide.actionSteps[0]}</p>
      <DoneButton off="홈트 했어요" on="스탬프 받았어요" />
    </section>
  );
}

export default function HealthInfoPage() {
  return (
    <main className="app has-nav">
      <div className="page">
        <div className="title-row">
          <BackLink href="/info" label="정보로" />
          <h1 className="h1-sm">의 · 건강</h1>
        </div>
        <Suspense fallback={<CheckupSkeleton />}>
          <CheckupSection />
        </Suspense>
        <Link className="card lg" href="/info/health/pharmacy" style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '16px 20px', textDecoration: 'none', color: 'inherit' }}>
          <span aria-hidden="true" style={{ display: 'grid', placeItems: 'center', width: 44, height: 44, borderRadius: 14, background: '#E3F4EA', fontSize: 22 }}>💊</span>
          <span style={{ flex: 1 }}>
            <span style={{ display: 'block', fontSize: 16, fontWeight: 800 }}>지금 문 연 약국</span>
            <span className="sub" style={{ display: 'block', fontSize: 13, marginTop: 2 }}>내 위치 근처 · 영업 중인 곳만</span>
          </span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2E3A63" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
        </Link>
        <HomeTraining />
      </div>
      <BottomNav />
    </main>
  );
}
