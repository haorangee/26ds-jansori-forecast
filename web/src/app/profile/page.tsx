// 내 정보 (로그인한 사용자 기준). 디자인: public/prototype/profile.html
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { connection } from 'next/server';
import { getCurrentUser } from '@/features/dev/testUser';
import { findRegion } from '@/features/regions/regions';
import { getProfileStats } from '@/features/profile/stats';

export const metadata: Metadata = { title: '내 정보 | 잔소리 예보' };

const OCCUPATION: Record<string, string> = { student: '학생', job_seeker: '취준', employee: '직장', other: '기타' };
const DAYS = ['월', '화', '수', '목', '금', '토', '일'];

function timeLabel(t: string | null): string {
  if (!t) return '저녁 8시';
  const [h, m] = t.split(':').map(Number);
  const ampm = h < 12 ? '아침' : h < 18 ? '오후' : '저녁';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `매일 ${ampm} ${h12}시${m ? ` ${m}분` : ''}`;
}

function Row({ href, label, value, last }: { href: string; label: string; value: string; last?: boolean }) {
  return (
    <Link
      href={href}
      style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 54, padding: '0 16px', borderBottom: last ? 0 : '1px solid #F0F2F8', textDecoration: 'none', color: 'inherit' }}
    >
      <span style={{ fontSize: 15, fontWeight: 500 }}>{label}</span>
      <span className="small">{value} ›</span>
    </Link>
  );
}

async function ProfileBody({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const sp = await searchParams;
  await connection();
  const user = await getCurrentUser();
  const region = findRegion(user.regionCode);
  const stats = await getProfileStats(user.id).catch(() => null);
  const summary = [user.occupation ? OCCUPATION[user.occupation] : null, region ? `${region.gu} ${region.dong}` : null, user.birthYear ? `${user.birthYear}년생` : null]
    .filter(Boolean)
    .join(' · ');

  return (
    <>
      {sp.id === 'created' && user.loginId && (
        <p role="status" style={{ fontSize: 13, fontWeight: 700, color: '#1F6B45', background: '#E3F4EA', padding: '10px 12px', borderRadius: 12 }}>
          아이디를 만들었어요. 다른 기기에서도 {user.loginId}로 로그인할 수 있어요.
        </p>
      )}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <div style={{ width: 72, height: 72, borderRadius: 36, background: '#DDE3F0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, fontWeight: 900, color: '#2E3A63' }}>
          {user.name ? user.name.slice(0, 1) : (
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#2E3A63" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>
          )}
        </div>
        <div style={{ minWidth: 0 }}>
          <h1 style={{ fontSize: 24, fontWeight: 900, letterSpacing: '-.8px' }}>{user.name ? `${user.name}님` : '내 정보'}</h1>
          <p className="sub" style={{ marginTop: 2 }}>{summary || '온보딩에서 정보를 입력해 주세요'}</p>
          {user.loginId && <p className="tiny" style={{ marginTop: 2 }}>아이디 {user.loginId}</p>}
        </div>
      </div>

      <div className="grid-3">
        <div style={{ padding: '14px 12px', borderRadius: 16, background: '#FFF1E4' }}>
          <p style={{ fontSize: 12, fontWeight: 700, color: '#9A4A0F' }}>연속 기록</p>
          <p style={{ marginTop: 4, fontSize: 22, fontWeight: 900, color: '#7A3A0B' }}>{stats?.streak ?? 0}일</p>
        </div>
        <div className="card" style={{ padding: '14px 12px', borderRadius: 16 }}>
          <p style={{ fontSize: 12, fontWeight: 700, color: '#4C5A85' }}>스탬프</p>
          <p style={{ marginTop: 4, fontSize: 22, fontWeight: 900 }}>{stats?.stamps ?? 0}개</p>
        </div>
        <div className="card" style={{ padding: '14px 12px', borderRadius: 16 }}>
          <p style={{ fontSize: 12, fontWeight: 700, color: '#4C5A85' }}>이번 달</p>
          <p style={{ marginTop: 4, fontSize: 22, fontWeight: 900 }}>{stats ? `${stats.monthDone}/${Math.max(stats.monthCards, stats.monthDone)}` : '0/0'}</p>
        </div>
      </div>

      <div>
        <p style={{ marginBottom: 8, fontSize: 13, fontWeight: 700, color: '#4C5A85' }}>이번 주 스탬프</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 6, textAlign: 'center' }}>
          {DAYS.map((d, i) => {
            const on = stats?.week[i] ?? false;
            return (
              <div key={d}>
                <div aria-label={`${d}요일 ${on ? '완료' : '미완료'}`} style={{ height: 36, borderRadius: 12, background: on ? '#2E3A63' : '#E6EAF3', display: 'grid', placeItems: 'center', color: '#fff', fontSize: 14 }}>
                  {on ? '✓' : ''}
                </div>
                <p className="tiny" style={{ marginTop: 4 }}>{d}</p>
              </div>
            );
          })}
        </div>
      </div>

      <nav className="card" aria-label="설정 메뉴" style={{ padding: 0, borderRadius: 20, overflow: 'hidden' }}>
        <Row href="/onboarding" label="내 정보 수정" value="동네 · 나이 · 직업" />
        <Row href="/profile" label="알림 시간" value={timeLabel(stats?.notifyTime ?? null)} />
        <Row href="/prototype/bills.html" label="공과금 등록" value="알림 설정" />
        {user.loginId ? (
          <Row href="/profile" label="아이디" value={user.loginId} />
        ) : (
          <Row href="/signup" label="아이디 만들기" value="다른 기기에서 이어 쓰기" />
        )}
        <Row href="/privacy" label="개인정보 처리방침" value="" last />
      </nav>

      {user.loginId ? (
        <a href="/logout" style={{ display: 'block', margin: '4px auto 0', textAlign: 'center', fontSize: 14, fontWeight: 700, color: '#5E6A8A', textDecoration: 'underline' }}>
          로그아웃
        </a>
      ) : (
        <p className="tiny" style={{ textAlign: 'center', lineHeight: 1.6 }}>
          지금은 이 브라우저에만 로그인돼 있어요. 기기를 바꿔도 이어 쓰려면 아이디를 만들어 주세요.
        </p>
      )}
    </>
  );
}

export default function ProfilePage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  return (
    <main className="app" style={{ paddingBottom: 32 }}>
      <div className="page" style={{ gap: 16 }}>
        <a className="icon-btn start" href="/prototype/home.html" aria-label="홈으로">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2E3A63" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
        </a>
        <Suspense fallback={<p className="sub">내 정보를 불러오는 중…</p>}>
          <ProfileBody searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
