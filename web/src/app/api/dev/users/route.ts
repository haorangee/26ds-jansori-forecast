// 개발용: 최근 가입자와 로그인 칸(password_hash)이 DB에 있는지 확인. 배포에서는 404.
// 비밀번호 해시는 보여 주지 않는다.
import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/server';

export async function GET() {
  if (process.env.NODE_ENV === 'production') return new NextResponse('Not found', { status: 404 });
  const db = supabaseAdmin();
  const column = await db.from('users').select('password_hash').limit(1);
  const { data, error } = await db
    .from('users')
    .select('id, auth_provider, provider_user_id, region_code, birth_year, created_at')
    .order('created_at', { ascending: false })
    .limit(20);
  return NextResponse.json({
    passwordColumn: column.error ? `없음 → db/migrations/002_password_login.sql 실행 필요 (${column.error.message})` : '있음',
    error: error?.message ?? null,
    users: (data ?? []).map((u) => ({ ...u, login_id: u.auth_provider === 'password' ? u.provider_user_id : null })),
  });
}
