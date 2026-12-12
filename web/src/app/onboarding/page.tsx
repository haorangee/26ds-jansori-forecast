// 온보딩 (처음 오면 입력해서 바로 시작, 이미 쿠키가 있으면 '내 정보 수정'으로 동작)
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { connection } from 'next/server';
import { getOptionalUser } from '@/features/dev/testUser';
import { OnboardingForm } from './OnboardingForm';

export const metadata: Metadata = { title: '온보딩 | 잔소리 예보' };

async function FormWithDefaults() {
  await connection();
  const user = await getOptionalUser();
  const defaults = {
    name: user?.name ?? null,
    regionCode: user?.onboarded ? user.regionCode : null,
    birthYear: user?.birthYear ?? null,
    gender: user?.gender ?? null,
    occupation: user?.occupation ?? null,
  };
  const isEdit = !!user?.onboarded;
  return (
    <>
      <h1 style={{ marginTop: 18, fontSize: 28, lineHeight: 1.3, fontWeight: 900, letterSpacing: -1 }}>
        {isEdit ? (
          <>내 정보를<br />바꿀게요</>
        ) : (
          <>어떤 잔소리가<br />필요할지 알려줘</>
        )}
      </h1>
      <p className="sub" style={{ marginTop: 8 }}>1분이면 끝나요. 나중에 언제든 바꿀 수 있어요.</p>
      <OnboardingForm defaults={defaults} isEdit={isEdit} />
      {!user && (
        <p style={{ marginTop: 14, textAlign: 'center', fontSize: 14, color: '#3B4770' }}>
          다른 기기에서 아이디를 만들었나요? <a href="/login" style={{ fontWeight: 700, color: '#2E3A63', textDecoration: 'underline' }}>로그인</a>
        </p>
      )}
    </>
  );
}

export default function OnboardingPage() {
  return (
    <main className="app" style={{ display: 'flex', flexDirection: 'column', padding: '24px 24px 32px' }}>
      <div className="topbar">
        <a className="icon-btn start" href="/prototype/index.html" aria-label="뒤로">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2E3A63" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
        </a>
        <div style={{ display: 'flex', gap: 6 }} aria-hidden="true">
          <span style={{ width: 22, height: 6, borderRadius: 3, background: '#2E3A63' }} />
        </div>
        <span style={{ width: 44 }} />
      </div>
      <Suspense fallback={<p className="sub" style={{ marginTop: 24 }}>불러오는 중…</p>}>
        <FormWithDefaults />
      </Suspense>
    </main>
  );
}
