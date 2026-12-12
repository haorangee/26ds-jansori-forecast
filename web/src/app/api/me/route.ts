// GET /api/me → 지금 사용자 정보 (시안 화면들이 브라우저 저장소 대신 이걸 읽는다)
// 로그인 안 했으면 401, 온보딩 전이면 onboarded: false
import { NextResponse } from 'next/server';
import { getOptionalUser } from '@/features/dev/testUser';
import { findRegion } from '@/features/regions/regions';
import { getProfileStats } from '@/features/profile/stats';

export async function GET() {
  const user = await getOptionalUser();
  if (!user) return NextResponse.json({ error: 'not_signed_in' }, { status: 401 });
  const region = findRegion(user.regionCode);
  const stats = user.onboarded ? await getProfileStats(user.id).catch(() => null) : null;
  return NextResponse.json(
    {
      name: user.name,
      loginId: user.loginId,
      onboarded: user.onboarded,
      regionCode: user.onboarded ? user.regionCode : null,
      district: user.onboarded ? region?.gu ?? null : null, // 시안 코드가 쓰는 '구'
      dong: user.onboarded ? region?.dong ?? null : null,
      birthYear: user.birthYear,
      gender: user.gender,
      occupation: user.occupation,
      streak: stats?.streak ?? 0,
      stamps: stats?.stamps ?? 0,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
