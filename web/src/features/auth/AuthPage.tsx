// 아이디 만들기 · 로그인 화면 틀
// - 아이디 만들기(/signup): 온보딩을 마친 익명 사용자만. 아직이면 온보딩, 이미 아이디가 있으면 내 정보로
// - 로그인(/login): 누구나 (다른 기기에서 이어 쓰기)
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getOptionalUser } from '@/features/dev/testUser';
import { AuthForm } from './AuthForm';

async function SignupGuard() {
  const user = await getOptionalUser();
  if (!user) redirect('/onboarding');
  if (user.loginId) redirect('/profile');
  return null;
}

export function AuthPage({ mode }: { mode: 'signup' | 'login' }) {
  const isSignup = mode === 'signup';
  return (
    <main className="app" style={{ display: 'flex', flexDirection: 'column', padding: '24px 24px 32px', minHeight: '100dvh' }}>
      {isSignup && (
        <Suspense fallback={null}>
          <SignupGuard />
        </Suspense>
      )}
      <div className="topbar">
        <a className="icon-btn start" href={isSignup ? '/profile' : '/prototype/index.html'} aria-label="뒤로">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2E3A63" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
        </a>
        <span />
        <span style={{ width: 44 }} />
      </div>
      <h1 style={{ marginTop: 18, fontSize: 28, lineHeight: 1.3, fontWeight: 900, letterSpacing: -1 }}>
        {isSignup ? (
          <>아이디를 만들고<br />어디서든 이어 써요</>
        ) : (
          <>다시 만나서<br />반가워요</>
        )}
      </h1>
      <p className="sub" style={{ marginTop: 8 }}>
        {isSignup ? '지금까지의 기록은 그대로 남아요. 선택이라 안 만들어도 돼요.' : '아이디를 만든 적이 있다면 로그인해 이어 써요.'}
      </p>
      <AuthForm mode={mode} />
    </main>
  );
}
