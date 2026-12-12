// 로그인 쿠키. 값은 "사용자id.서명" 형태라서 서명 비밀값(SESSION_SECRET) 없이는 위조할 수 없다.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

export const SESSION_COOKIE = 'jansori_session';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 16) return s;
  if (process.env.NODE_ENV === 'production') throw new Error('SESSION_SECRET 환경 변수(16자 이상)가 필요해요');
  return 'dev-only-session-secret-change-me';
}

function sign(id: string): string {
  return createHmac('sha256', secret()).update(id).digest('base64url');
}

/** 쿠키에서 사용자 id를 읽는다. 없거나 서명이 틀리면 null */
export async function readUserId(): Promise<string | null> {
  const v = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!v) return null;
  const [id, sig] = v.split('.');
  if (!id || !sig || !UUID.test(id)) return null;
  const a = Buffer.from(sig);
  const b = Buffer.from(sign(id));
  return a.length === b.length && timingSafeEqual(a, b) ? id : null;
}

/** 서버 액션·라우트 핸들러에서만 호출 가능 */
export async function writeUserId(id: string): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, `${id}.${sign(id)}`, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 30, // 30일
  });
}

export async function clearUserId(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}
