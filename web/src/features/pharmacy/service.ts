// 지금 시각 + 위치(또는 내 구) 기준으로 약국 영업 상태를 정리한다.
import { fetchByGu, fetchNearby, guFromAddress } from './api';
import { dutyDay, isHoliday, kstMinutes } from './holidays';
import { judge, STATUS_ORDER, type Judgement } from './hours';

export interface PharmacyRow extends Judgement {
  hpid: string;
  name: string;
  addr: string;
  tel: string | null;
  distanceKm: number | null;
  mapUrl: string;
}

export interface PharmacyResult {
  basis: 'location' | 'gu';
  gu: string | null;
  holiday: boolean;
  rows: PharmacyRow[];
  openCount: number;
}

/** 두 좌표 사이 거리(km). API는 좌표를 반올림해서 부르므로 거리는 실제 위치로 다시 계산한다 */
export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

const mapUrl = (name: string, lat: number, lon: number) =>
  `https://map.kakao.com/link/map/${encodeURIComponent(name)},${lat},${lon}`;

function sortRows(rows: PharmacyRow[]): PharmacyRow[] {
  return rows.sort(
    (a, b) =>
      STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
      (a.distanceKm ?? 99) - (b.distanceKm ?? 99) ||
      (b.minutesLeft ?? 0) - (a.minutesLeft ?? 0),
  );
}

/** 현재 위치 기준. 공휴일이면 공휴일 영업시간(8번)으로 다시 판정한다 */
export async function pharmaciesNear(lat: number, lon: number, now: Date): Promise<PharmacyResult> {
  const nowMin = kstMinutes(now);
  const holiday = isHoliday(now);
  const near = await fetchNearby(lat, lon);
  const gu = near[0] ? guFromAddress(near[0].addr) : null;

  let holidayHours: Map<string, { start: string | null; end: string | null }> | null = null;
  if (holiday && gu) {
    const list = await fetchByGu(gu, 8);
    holidayHours = new Map(list.map((p) => [p.hpid, { start: p.start, end: p.end }]));
  }

  const rows = near.map((p) => {
    const hours = holidayHours ? holidayHours.get(p.hpid) ?? { start: null, end: null } : p;
    return {
      ...judge(hours, nowMin),
      hpid: p.hpid,
      name: p.name,
      addr: p.addr,
      tel: p.tel,
      distanceKm: Number.isFinite(p.lat) && Number.isFinite(p.lon) ? distanceKm(lat, lon, p.lat, p.lon) : p.distanceKm,
      mapUrl: mapUrl(p.name, p.lat, p.lon),
    };
  });
  const sorted = sortRows(rows);
  return { basis: 'location', gu, holiday, rows: sorted, openCount: sorted.filter((r) => r.status === 'open' || r.status === 'closing').length };
}

/** 위치를 못 받았을 때: 내 동네가 속한 구 전체 */
export async function pharmaciesInGu(gu: string, now: Date): Promise<PharmacyResult> {
  const nowMin = kstMinutes(now);
  const day = dutyDay(now);
  const list = await fetchByGu(gu, day);
  const rows = list.map((p) => ({
    ...judge(p, nowMin),
    hpid: p.hpid,
    name: p.name,
    addr: p.addr,
    tel: p.tel,
    distanceKm: null,
    mapUrl: mapUrl(p.name, p.lat, p.lon),
  }));
  const sorted = sortRows(rows);
  return { basis: 'gu', gu, holiday: day === 8, rows: sorted, openCount: sorted.filter((r) => r.status === 'open' || r.status === 'closing').length };
}
