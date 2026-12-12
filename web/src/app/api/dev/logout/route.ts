// 개발용: 익명 쿠키를 지워 온보딩을 처음부터 다시 볼 수 있게 한다. 배포에서는 404.
import { NextResponse } from 'next/server';
import { SESSION_COOKIE } from '@/lib/session';

export async function GET(req: Request) {
  if (process.env.NODE_ENV === 'production') return new NextResponse('Not found', { status: 404 });
  const res = NextResponse.redirect(new URL('/', req.url));
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
