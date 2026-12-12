// 국립중앙의료원 전국 약국 정보 조회 서비스 (공공데이터포털 15000576)
// 인증키는 공공데이터포털 일반 인증키 하나로 기상청과 같이 쓴다.
import { cacheLife } from 'next/cache';

const BASE = 'https://apis.data.go.kr/B552657/ErmctInsttInfoInqireService';

function serviceKey(): string {
  const raw = (process.env.DATA_GO_KR_SERVICE_KEY ?? process.env.KMA_SERVICE_KEY)?.trim();
  if (!raw) throw new Error('DATA_GO_KR_SERVICE_KEY(또는 KMA_SERVICE_KEY) 환경 변수가 없어요');
  return /%[0-9A-Fa-f]{2}/.test(raw) ? decodeURIComponent(raw) : raw;
}

type Item = Record<string, string>;

function parseItems(xml: string): Item[] {
  const items: Item[] = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const o: Item = {};
    for (const f of m[1].matchAll(/<(\w+)>([\s\S]*?)<\/\1>/g)) o[f[1]] = f[2].trim();
    items.push(o);
  }
  return items;
}

async function call(op: string, params: Record<string, string>): Promise<Item[]> {
  const qs = new URLSearchParams({ serviceKey: serviceKey(), pageNo: '1', ...params });
  const res = await fetch(`${BASE}/${op}?${qs}`, { cache: 'no-store' });
  const text = await res.text();
  const code = text.match(/<resultCode>(.*?)<\/resultCode>/)?.[1];
  if (!res.ok || (code && code !== '00')) {
    const msg = text.match(/<(?:resultMsg|returnAuthMsg)>(.*?)<\//)?.[1] ?? text.slice(0, 200);
    throw new Error(`약국 API 오류 (HTTP ${res.status}, ${code ?? '-'}): ${msg}`);
  }
  return parseItems(text);
}

export interface NearbyPharmacy {
  hpid: string;
  name: string;
  addr: string;
  tel: string | null;
  distanceKm: number;
  lat: number;
  lon: number;
  start: string | null; // 오늘 요일 기준 (API가 계산)
  end: string | null;
}

/** 좌표 주변 약국 (가까운 순). 좌표는 약 100m 단위로 반올림해서 10분 캐시 */
export async function fetchNearby(lat: number, lon: number, rows = 40): Promise<NearbyPharmacy[]> {
  'use cache';
  cacheLife('minutes');
  const items = await call('getParmacyLcinfoInqire', {
    WGS84_LAT: lat.toFixed(3),
    WGS84_LON: lon.toFixed(3),
    numOfRows: String(rows),
  });
  return items
    .map((i) => ({
      hpid: i.hpid,
      name: i.dutyName,
      addr: i.dutyAddr,
      tel: i.dutyTel1 || null,
      distanceKm: Number(i.distance),
      lat: Number(i.latitude),
      lon: Number(i.longitude),
      start: i.startTime || null,
      end: i.endTime || null,
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

export interface GuPharmacy {
  hpid: string;
  name: string;
  addr: string;
  tel: string | null;
  lat: number;
  lon: number;
  start: string | null; // 요청한 요일(qt)의 영업시간
  end: string | null;
}

/** 서울 한 구의 약국 + 특정 요일(1~7, 공휴일 8) 영업시간. 하루 몇 번만 바뀌어서 1시간 캐시 */
export async function fetchByGu(gu: string, qt: number): Promise<GuPharmacy[]> {
  'use cache';
  cacheLife('hours');
  const items = await call('getParmacyListInfoInqire', {
    Q0: '서울특별시',
    Q1: gu,
    QT: String(qt),
    numOfRows: '500',
  });
  return items.map((i) => ({
    hpid: i.hpid,
    name: i.dutyName,
    addr: i.dutyAddr,
    tel: i.dutyTel1 || null,
    lat: Number(i.wgs84Lat),
    lon: Number(i.wgs84Lon),
    start: i[`dutyTime${qt}s`] || null,
    end: i[`dutyTime${qt}c`] || null,
  }));
}

/** 주소에서 '성북구' 같은 구 이름을 뽑는다 */
export function guFromAddress(addr: string): string | null {
  return addr.match(/서울특별시\s+(\S+구)/)?.[1] ?? null;
}
