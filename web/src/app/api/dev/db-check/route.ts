// 개발 확인용: Supabase 연결과 B 시드 데이터가 들어갔는지 본다.
// GET /api/dev/db-check   (배포 환경에서는 404)
// 키 값은 절대 응답에 넣지 않는다. 종류(앞부분)와 URL 형식만 보여준다.
import { NextResponse } from 'next/server';
import { connection } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/server';

function describeEnv() {
  const url = process.env.SUPABASE_URL ?? '';
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';
  let host = '(없음)';
  let urlLooksRight = false;
  try {
    const u = new URL(url);
    host = u.host + (u.pathname !== '/' ? u.pathname : '');
    urlLooksRight = /^[a-z0-9]+\.supabase\.co$/.test(u.host) && (u.pathname === '/' || u.pathname === '');
  } catch {
    host = url ? '(URL 형식이 아님)' : '(없음)';
  }
  const keyKind = !key
    ? '(없음)'
    : key.startsWith('sb_secret_')
      ? 'secret 키 (맞음)'
      : key.startsWith('sb_publishable_')
        ? 'publishable 키 (틀림: secret 키가 필요해요)'
        : key.startsWith('eyJ')
          ? '예전 형식 키 (service_role인지 anon인지 확인 필요)'
          : '알 수 없는 형식';
  return {
    url: host,
    urlLooksRight,
    urlHint: urlLooksRight ? undefined : 'https://<프로젝트ID>.supabase.co 형태여야 해요 (대시보드 주소가 아니에요)',
    keyKind,
    keyHasSpaces: /\s|"|'/.test(key),
  };
}

export async function GET() {
  await connection();
  if (process.env.NODE_ENV === 'production') return new NextResponse('Not found', { status: 404 });
  const env = describeEnv();

  try {
    const db = supabaseAdmin();
    const [regions, guides, anam] = await Promise.all([
      db.from('regions').select('code', { count: 'exact', head: true }),
      db.from('guides').select('slug, topic_key, title').order('slug'),
      db.from('regions').select('code, sigungu, eupmyeondong, nx, ny').eq('eupmyeondong', '안암동').maybeSingle(),
    ]);
    const failed = [regions, guides, anam].find((r) => r.error);
    if (failed?.error) {
      // 라이브러리가 메시지를 못 읽은 경우를 위해 같은 요청을 직접 보내 원문을 본다
      const raw = await fetch(`${process.env.SUPABASE_URL}/rest/v1/regions?select=code&limit=1`, {
        headers: { apikey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? '' },
        cache: 'no-store',
      }).then(async (r) => ({
        status: r.status,
        contentType: r.headers.get('content-type'),
        body: (await r.text()).slice(0, 500),
      })).catch((e) => ({ status: 0, contentType: null, body: String(e) }));
      return NextResponse.json({
        raw,
        ok: false,
        step: 'query',
        status: failed.status,
        statusText: failed.statusText,
        error: failed.error.message,
        code: failed.error.code,
        details: failed.error.details,
        hint: failed.error.hint,
        env,
      });
    }

    return NextResponse.json({
      ok: true,
      regions: { count: regions.count, expected: 427 },
      guides: { count: guides.data?.length ?? 0, expected: 5, slugs: guides.data?.map((g) => g.slug) },
      sample: anam.data,
      env,
    });
  } catch (e) {
    return NextResponse.json({ ok: false, step: 'connect', error: e instanceof Error ? e.message : String(e), env });
  }
}
