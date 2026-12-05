// DB와 온보딩(A 담당)이 연결되기 전까지 쓰는 테스트 사용자.
// 연결되면 이 파일 대신 users 테이블에서 읽는다. (getCurrentUser 로 교체 예정)
import type { Gender } from '@/features/health/checkup';

export interface AppUser {
  id: string;
  name: string;
  regionCode: string; // regions.code
  birthYear: number | null;
  gender: Gender;
  occupation: 'student' | 'job_seeker' | 'employee' | 'other' | null;
}

export const TEST_USER: AppUser = {
  id: '00000000-0000-0000-0000-000000000001',
  name: '땡땡',
  regionCode: '1129060000', // 서울특별시 성북구 안암동
  birthYear: 2004,
  gender: 'female',
  occupation: 'student',
};

/** 지금 사용자. 나중에 세션·DB 조회로 바뀐다 */
export async function getCurrentUser(): Promise<AppUser> {
  return TEST_USER;
}
