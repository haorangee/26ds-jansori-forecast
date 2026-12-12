// 온보딩 서버 액션이 돌려주는 상태 (actions.ts 는 'use server' 라 타입을 여기 둔다)
export interface OnboardingState {
  error?: string;
  field?: 'name' | 'region' | 'birthYear' | 'occupation';
}
