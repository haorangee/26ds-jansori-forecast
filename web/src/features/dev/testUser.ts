// 지금 사용자 정보.
// 로그인하면 서명된 쿠키(jansori_session)에 users.id 가 저장되고, 여기서 그 사용자를 DB에서 읽는다.
// 개발 서버에서 로그인 안 했으면 테스트 사용자(db/seed/test_user.sql)로 보여 준다. 배포에서는 첫 화면으로 보낸다.
import { redirect } from 'next/navigation';
import type { Gender } from '@/features/health/checkup';
import { supabaseAdmin } from '@/lib/supabase/server';
import { readUserId } from '@/lib/session';

export interface AppUser {
  id: string;
  name: string | null; // 회원가입 때 받은 이름 (users.name)
  regionCode: string; // regions.code
  birthYear: number | null;
  gender: Gender;
  occupation: 'student' | 'job_seeker' | 'employee' | 'other' | null;
  loginId: string | null;
  onboarded: boolean; // 동네·태어난 해까지 입력했는지
}

export const TEST_USER_ID = '00000000-0000-0000-0000-000000000001';

export const TEST_USER: AppUser = {
  id: TEST_USER_ID,
  name: '땡땡',
  regionCode: '1129060000', // 서울특별시 성북구 안암동
  birthYear: 2004,
  gender: 'female',
  occupation: 'student',
  loginId: null,
  onboarded: true,
};

/** users 테이블에서 한 명을 읽는다. 없거나 실패하면 null */
export async function getUserById(id: string): Promise<AppUser | null> {
  try {
    const base = 'id, birth_year, gender, occupation, region_code, provider_user_id';
    interface Row {
      id: string;
      name?: string | null;
      birth_year: number | null;
      gender: Gender;
      occupation: AppUser['occupation'];
      region_code: string | null;
      provider_user_id: string | null;
    }
    const query = async (cols: string) => {
      const r = await supabaseAdmin().from('users').select(cols).eq('id', id).is('deleted_at', null).maybeSingle();
      return { data: r.data as unknown as Row | null, error: r.error };
    };
    let { data, error } = await query(`${base}, name`);
    // name 칸(db/migrations/003_user_name.sql)이 아직 없으면 이름 없이 다시 읽는다
    if (error && /name/.test(error.message)) ({ data, error } = await query(base));
    if (error || !data) return null;
    return {
      id: data.id,
      name: data.name ?? (data.id === TEST_USER_ID ? TEST_USER.name : null),
      regionCode: data.region_code ?? TEST_USER.regionCode,
      birthYear: data.birth_year,
      gender: data.gender,
      occupation: data.occupation,
      loginId: data.provider_user_id ?? null,
      onboarded: !!data.region_code && !!data.birth_year,
    };
  } catch {
    return null;
  }
}

/** 쿠키의 사용자. 온보딩 전이거나 DB에 없으면 null (리다이렉트 없음) */
export async function getOptionalUser(): Promise<AppUser | null> {
  const id = await readUserId();
  return id ? getUserById(id) : null;
}

/**
 * 지금 사용자. 쿠키가 있으면 그 사용자, 없으면
 * - 개발 서버: 테스트 사용자 (USE_TEST_USER=0 이면 끔)
 * - 배포: 첫 화면(회원가입·로그인)으로 보낸다
 * 로그인했지만 온보딩을 안 끝냈으면 온보딩으로 보낸다.
 */
export async function getCurrentUser(): Promise<AppUser> {
  const user = await getOptionalUser();
  if (user && !user.onboarded) redirect('/onboarding');
  if (user) return user;
  if (process.env.NODE_ENV !== 'production' && process.env.USE_TEST_USER !== '0') {
    return (await getUserById(TEST_USER_ID)) ?? TEST_USER;
  }
  redirect('/prototype/index.html');
}

/** API 라우트용: 리다이렉트 대신 null. 개발 서버에서 쿠키가 없으면 테스트 사용자 */
export async function getApiUser(): Promise<AppUser | null> {
  const user = await getOptionalUser();
  if (user) return user;
  if (process.env.NODE_ENV !== 'production' && process.env.USE_TEST_USER !== '0') {
    return (await getUserById(TEST_USER_ID)) ?? TEST_USER;
  }
  return null;
}
