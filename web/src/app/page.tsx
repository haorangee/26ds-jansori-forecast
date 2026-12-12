// 첫 주소(/): 로그인 안 했으면 첫 화면(회원가입·로그인), 온보딩 전이면 온보딩, 다 했으면 홈.
// TODO(A): 진짜 첫 화면·홈이 생기면 아래 두 주소만 바꾸면 된다.
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getOptionalUser } from '@/features/dev/testUser';

const LANDING = '/prototype/index.html';
const HOME = '/prototype/home.html';

async function Gate(): Promise<null> {
  const user = await getOptionalUser();
  redirect(!user ? LANDING : user.onboarded ? HOME : '/onboarding');
  return null; // redirect 가 먼저 끝내므로 실제로는 오지 않음
}

export default function RootPage() {
  return (
    <Suspense
      fallback={
        <main className="app" style={{ display: 'grid', placeItems: 'center' }}>
          <a href={LANDING}>잔소리 예보 열기</a>
        </main>
      }
    >
      <Gate />
    </Suspense>
  );
}
