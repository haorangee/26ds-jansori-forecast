// 개발용: 국립중앙의료원 약국 API 응답 모양 확인 (배포 전 삭제)
// 예) /api/dev/pharmacy?op=list&gu=성북구&qt=6
//     /api/dev/pharmacy?op=loc&lat=37.5894&lon=127.0167
const BASE = 'https://apis.data.go.kr/B552657/ErmctInsttInfoInqireService';
const OPS: Record<string, string> = {
  list: 'getParmacyListInfoInqire',
  loc: 'getParmacyLcinfoInqire',
  base: 'getParmacyBassInfoInqire',
};

function parseItems(xml: string) {
  const items: Record<string, string>[] = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const o: Record<string, string> = {};
    for (const f of m[1].matchAll(/<(\w+)>([\s\S]*?)<\/\1>/g)) o[f[1]] = f[2];
    items.push(o);
  }
  return items;
}

export async function GET(req: Request) {
  if (process.env.NODE_ENV === 'production') return new Response('not found', { status: 404 });
  const q = new URL(req.url).searchParams;
  const op = q.get('op') ?? 'list';
  const rawKey = process.env.KMA_SERVICE_KEY?.trim() ?? '';
  const key = /%[0-9A-Fa-f]{2}/.test(rawKey) ? decodeURIComponent(rawKey) : rawKey;

  const params = new URLSearchParams({ serviceKey: key, pageNo: '1', numOfRows: q.get('n') ?? '5' });
  if (op === 'list') {
    params.set('Q0', '서울특별시');
    params.set('Q1', q.get('gu') ?? '성북구');
    if (q.get('qt')) params.set('QT', q.get('qt')!);
  } else if (op === 'loc') {
    params.set('WGS84_LAT', q.get('lat') ?? '37.5894');
    params.set('WGS84_LON', q.get('lon') ?? '127.0167');
  } else if (op === 'base') {
    params.set('HPID', q.get('hpid') ?? '');
  }

  const url = `${BASE}/${OPS[op]}?${params}`;
  try {
    const res = await fetch(url, { cache: 'no-store' });
    const text = await res.text();
    const items = parseItems(text);
    return Response.json({
      op: OPS[op],
      status: res.status,
      resultCode: text.match(/<resultCode>(.*?)<\/resultCode>/)?.[1] ?? null,
      resultMsg: text.match(/<resultMsg>(.*?)<\/resultMsg>/)?.[1] ?? null,
      totalCount: text.match(/<totalCount>(.*?)<\/totalCount>/)?.[1] ?? null,
      fields: items[0] ? Object.keys(items[0]) : [],
      items,
      raw: items.length ? undefined : text.slice(0, 800),
    });
  } catch (e) {
    return Response.json({ op: OPS[op], error: String(e) }, { status: 500 });
  }
}
