// 지금 사용자 정보.
// 온보딩·로그인(A 담당)이 연결되기 전까지는 테스트 사용자 1명(db/seed/test_user.sql)을 DB에서 읽는다.
// DB를 못 읽으면 아래 기본값으로 동작해서 화면 개발이 멈추지 않게 한다.
import type { Gender } from '@/features/health/checkup';
import { supabaseAdmin } from '@/lib/supabase/server';

export interface AppUser {
  id: string;
  name: string;
  regionCode: string; // regions.code
  birthYear: number | null;
  gender: Gender;
  occupation: 'student' | 'job_seeker' | 'employee' | 'other' | null;
}

export const TEST_USER_ID = '00000000-0000-0000-0000-000000000001';

export const TEST_USER: AppUser = {
  id: TEST_USER_ID,
  name: '땡땡',
  regionCode: '1129060000', // 서울특별시 성북구 안암동
  birthYear: 2004,
  gender: 'female',
  occupation: 'student',
};

/** users 테이블에서 한 명을 읽는다. 없거나 실패하면 null */
export async function getUserById(id: string): Promise<AppUser | null> {
  try {
    const { data, error } = await supabaseAdmin()
      .from('users')
      .select('id, birth_year, gender, occupation, region_code')
      .eq('id', id)
      .is('deleted_at', null)
      .maybeSingle();
    if (error || !data) return null;
    return {
      id: data.id,
      name: TEST_USER.name, // users 테이블에 이름 칸이 없어 지금은 고정 (A와 정하기)
      regionCode: data.region_code ?? TEST_USER.regionCode,
      birthYear: data.birth_year,
      gender: data.gender,
      occupation: data.occupation,
    };
  } catch {
    return null;
  }
}

/**
 * 지금 사용자. TODO(A): 로그인/익명 쿠키가 생기면 거기서 id를 읽도록 바꾼다.
 * 지금은 테스트 사용자를 DB에서 읽고, 실패하면 기본값을 쓴다.
 */
export async function getCurrentUser(): Promise<AppUser> {
  return (await getUserById(TEST_USER_ID)) ?? TEST_USER;
}
