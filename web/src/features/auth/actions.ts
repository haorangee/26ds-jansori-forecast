'use server';
// 회원가입 · 로그인. 성공하면 서명된 쿠키를 심고 다음 화면으로 보낸다.
import { redirect } from 'next/navigation';
import { supabaseAdmin } from '@/lib/supabase/server';
import { hashPassword, verifyPassword } from '@/lib/password';
import { readUserId, writeUserId } from '@/lib/session';
import { checkLoginId, checkPassword, normalizeLoginId } from './rules';
import type { AuthState } from './state';

const HOME = '/prototype/home.html'; // TODO(A): 진짜 홈이 생기면 '/' 로

/** 아이디 중복 확인 버튼용. 실제 가입 때도 DB 유일 인덱스가 한 번 더 막는다 */
export async function checkLoginIdAvailable(raw: string): Promise<{ ok: boolean; message: string }> {
  const loginId = normalizeLoginId(raw);
  const err = checkLoginId(loginId);
  if (err) return { ok: false, message: err };
  try {
    const { count, error } = await supabaseAdmin()
      .from('users')
      .select('id', { count: 'exact', head: true })
      .eq('auth_provider', 'password')
      .eq('provider_user_id', loginId);
    if (error) throw error;
    return (count ?? 0) > 0
      ? { ok: false, message: '이미 있는 아이디예요. 다른 아이디를 써 주세요' }
      : { ok: true, message: '사용할 수 있는 아이디예요' };
  } catch (e) {
    console.error('[signup] 중복 확인 실패', e);
    return { ok: false, message: '지금은 확인할 수 없어요. 잠시 후 다시 눌러 주세요' };
  }
}

/**
 * 아이디 만들기: 지금 쓰고 있는 (익명) 계정에 아이디·비밀번호를 붙인다.
 * 데이터는 그대로 이어지고, 다른 기기에서 로그인할 수 있게 된다.
 */
export async function signUp(_prev: AuthState, form: FormData): Promise<AuthState> {
  const loginId = normalizeLoginId(String(form.get('loginId') ?? ''));
  const password = String(form.get('password') ?? '');
  const confirm = String(form.get('passwordConfirm') ?? '');

  const idErr = checkLoginId(loginId);
  if (idErr) return { error: idErr, field: 'loginId', loginId };
  const pwErr = checkPassword(password);
  if (pwErr) return { error: pwErr, field: 'password', loginId };
  if (password !== confirm) return { error: '비밀번호가 서로 달라요', field: 'passwordConfirm', loginId };

  const userId = await readUserId();
  if (!userId) redirect('/onboarding');

  try {
    const { data, error } = await supabaseAdmin()
      .from('users')
      .update({ auth_provider: 'password', provider_user_id: loginId, password_hash: await hashPassword(password), updated_at: new Date().toISOString() })
      .eq('id', userId)
      .eq('auth_provider', 'anonymous')
      .is('deleted_at', null)
      .select('id');
    if (error) {
      if (error.code === '23505') return { error: '이미 있는 아이디예요. 다른 아이디를 써 주세요', field: 'loginId', loginId };
      throw error;
    }
    if (!data?.length) return { error: '이미 아이디가 있는 계정이에요', loginId };
  } catch (e) {
    console.error('[signup] 실패', e);
    const detail = process.env.NODE_ENV !== 'production' && e && typeof e === 'object' && 'message' in e ? ` (개발용: ${String(e.message)})` : '';
    return { error: `아이디를 만들지 못했어요. 잠시 후 다시 시도해 주세요.${detail}`, loginId };
  }
  redirect('/profile?id=created');
}

export async function logIn(_prev: AuthState, form: FormData): Promise<AuthState> {
  const loginId = normalizeLoginId(String(form.get('loginId') ?? ''));
  const password = String(form.get('password') ?? '');
  const fail: AuthState = { error: '아이디 또는 비밀번호가 맞지 않아요', field: 'password', loginId };
  if (!loginId || !password) return fail;

  let next = HOME;
  try {
    const { data, error } = await supabaseAdmin()
      .from('users')
      .select('id, password_hash, region_code, birth_year')
      .eq('auth_provider', 'password')
      .eq('provider_user_id', loginId)
      .is('deleted_at', null)
      .maybeSingle();
    if (error) throw error;
    if (!data || !(await verifyPassword(password, data.password_hash))) return fail;
    await writeUserId(data.id);
    if (!data.region_code || !data.birth_year) next = '/onboarding';
  } catch (e) {
    console.error('[login] 실패', e);
    return { error: '로그인하지 못했어요. 잠시 후 다시 시도해 주세요.', loginId };
  }
  redirect(next);
}
