export interface AuthState {
  error?: string;
  field?: 'name' | 'loginId' | 'password' | 'passwordConfirm';
  loginId?: string; // 실패해도 아이디·이름은 다시 채워 두기
  name?: string;
}
