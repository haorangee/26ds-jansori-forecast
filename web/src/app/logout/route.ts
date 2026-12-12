// 로그아웃: 쿠키를 지우고 첫 화면으로
import { NextResponse } from 'next/server';
import { SESSION_COOKIE } from '@/lib/session';

export async function GET(req: Request) {
  const res = NextResponse.redirect(new URL('/prototype/index.html', req.url));
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
