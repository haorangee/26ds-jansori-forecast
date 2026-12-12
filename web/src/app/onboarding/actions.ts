'use server';
// 온보딩 저장. 로그인 없이 시작하는 게 기본이다.
// - 처음 온 사람: 익명 사용자(users)를 만들고 서명된 쿠키로 기억한다 (아이디·비밀번호 없음)
// - 이미 쿠키가 있는 사람: 같은 행을 고친다 ('내 정보 수정')
import { redirect } from 'next/navigation';
import { findRegion } from '@/features/regions/regions';
import { supabaseAdmin } from '@/lib/supabase/server';
import { readUserId, writeUserId } from '@/lib/session';
import { checkName, normalizeName } from '@/features/auth/rules';
import { toKst } from '@/lib/kst';
import type { OnboardingState } from './state';

const GENDERS = ['female', 'male', 'prefer_not_to_say'] as const;
const OCCUPATIONS = ['student', 'job_seeker', 'employee', 'other'] as const;

export async function saveOnboarding(_prev: OnboardingState, form: FormData): Promise<OnboardingState> {
  const name = normalizeName(String(form.get('name') ?? ''));
  const regionCode = String(form.get('regionCode') ?? '');
  const yearText = String(form.get('birthYear') ?? '').trim();
  const genderRaw = String(form.get('gender') ?? '');
  const occupationRaw = String(form.get('occupation') ?? '');

  const nameErr = checkName(name);
  if (nameErr) return { error: nameErr, field: 'name' };
  if (!findRegion(regionCode)) return { error: '사는 동네를 목록에서 골라 주세요', field: 'region' };

  const thisYear = toKst(new Date()).year;
  const birthYear = Number(yearText);
  if (!/^\d{4}$/.test(yearText) || birthYear < 1920 || birthYear > thisYear - 14) {
    return { error: `태어난 해를 4자리로 적어 주세요 (예: 2004)`, field: 'birthYear' };
  }
  const gender = (GENDERS as readonly string[]).includes(genderRaw) ? genderRaw : null;
  if (!(OCCUPATIONS as readonly string[]).includes(occupationRaw)) {
    return { error: '지금 나는 어떤지 하나 골라 주세요', field: 'occupation' };
  }

  const db = supabaseAdmin();
  const profile = { name, birth_year: birthYear, gender, occupation: occupationRaw, region_code: regionCode };

  try {
    const userId = await readUserId();
    let found = false;
    if (userId) {
      const { data, error } = await db
        .from('users')
        .update({ ...profile, updated_at: new Date().toISOString() })
        .eq('id', userId)
        .is('deleted_at', null)
        .select('id');
      if (error) throw error;
      found = (data?.length ?? 0) > 0;
    }
    if (!found) {
      const { data, error } = await db.from('users').insert({ auth_provider: 'anonymous', ...profile }).select('id').single();
      if (error) throw error;
      const id = data.id as string;
      await db.from('user_settings').upsert({ user_id: id }, { onConflict: 'user_id', ignoreDuplicates: true });
      await db.from('consents').insert({ user_id: id, type: 'privacy_required', agreed: true, version: 'v1' });
      await writeUserId(id);
    }
  } catch (e) {
    console.error('[onboarding] 저장 실패', e);
    const detail = process.env.NODE_ENV !== 'production' && e && typeof e === 'object' && 'message' in e ? ` (개발용: ${String(e.message)})` : '';
    return { error: `저장하지 못했어요. 잠시 후 다시 시도해 주세요.${detail}` };
  }

  // TODO(A): 진짜 홈이 생기면 '/' 로
  redirect('/prototype/home.html');
}
