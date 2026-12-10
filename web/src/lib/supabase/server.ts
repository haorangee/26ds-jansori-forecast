// Supabase 서버 전용 클라이언트 (secret / service_role 키 사용).
// 모든 권한이 있는 키라서 서버 코드(route.ts, 서버 컴포넌트)에서만 불러야 한다.
// 'use client' 파일에서 import 하면 안 된다.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let client: SupabaseClient | null = null;

export function supabaseAdmin(): SupabaseClient {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error('SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY 환경 변수가 없어요 (web/.env.local 확인 후 dev 서버 재시작)');
  }
  client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}
