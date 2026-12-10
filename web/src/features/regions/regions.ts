// 서울 읍·면·동 목록 (기상청 격자 엑셀에서 뽑음, db/seed/regions_seoul.sql 과 같은 데이터)
// DB가 붙기 전에도 지역 이름·격자를 찾을 수 있게 코드에 같이 둔다.
import list from './seoul.json';

export interface Region {
  code: string; // 행정구역코드 (regions.code)
  gu: string;   // 시군구
  dong: string; // 읍면동
  nx: number;   // 기상청 예보 격자
  ny: number;
}

export const SEOUL_REGIONS = list as Region[];

const byCode = new Map(SEOUL_REGIONS.map((r) => [r.code, r]));

export function findRegion(code: string | null | undefined): Region | null {
  return code ? byCode.get(code) ?? null : null;
}

export function regionLabel(r: Region): string {
  return `${r.gu} ${r.dong}`;
}
