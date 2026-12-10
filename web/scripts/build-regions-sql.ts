/**
 * 기상청 격자 엑셀 → regions 테이블 INSERT SQL 만들기
 *
 * 준비: 공공데이터포털 '기상청_단기예보 조회서비스' 참고문서(활용가이드 zip) 안의
 *       격자 위경도 엑셀 파일을 web/data/ 에 넣는다. (.xlsx 또는 엑셀에서 'CSV UTF-8'로 저장한 .csv)
 *
 * 실행 (web 폴더에서):
 *   npx tsx scripts/build-regions-sql.ts data/격자파일.xlsx ../db/seed/regions.sql
 *   시·도만 넣기:    ... --sido 서울특별시
 *   서비스 지역 표시: ... --supported-all   (넣는 지역 전부 is_supported = true)
 *                    ... --supported 1129072000,1129071000   (행정구역코드, 쉼표로 여러 개)
 *
 * 결과 SQL을 Supabase SQL Editor에서 실행하면 regions 가 채워진다.
 * 같은 코드가 이미 있으면 덮어쓴다(ON CONFLICT). 여러 번 실행해도 안전하다.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { extname } from 'node:path';

type Row = Record<string, string>;

interface RegionRow {
  code: string;
  sido: string;
  sigungu: string;
  eupmyeondong: string;
  nx: number;
  ny: number;
  lat: number | null;
  lng: number | null;
}

const norm = (s: string) => s.replace(/\s+/g, '').replace(/^﻿/, '');

/** 따옴표를 처리하는 간단한 CSV 파서 */
export function parseCsv(text: string): Row[] {
  const lines: string[][] = [];
  let cur: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { cur.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      cur.push(field); field = '';
      if (cur.some((v) => v !== '')) lines.push(cur);
      cur = [];
    } else field += ch;
  }
  if (field !== '' || cur.length) { cur.push(field); if (cur.some((v) => v !== '')) lines.push(cur); }
  const header = lines[0].map(norm);
  return lines.slice(1).map((cells) => Object.fromEntries(header.map((h, i) => [h, (cells[i] ?? '').trim()])));
}

async function readRows(path: string): Promise<Row[]> {
  if (extname(path).toLowerCase() === '.csv') return parseCsv(readFileSync(path, 'utf8'));
  // .xlsx 는 SheetJS(xlsx 패키지)로 읽는다: npm i -D xlsx
  // 패키지가 없어도 next build 타입 검사가 깨지지 않게 이름을 변수로 넘긴다.
  const pkg = 'xlsx';
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const XLSX: any = await import(pkg);
  const wb = XLSX.read(readFileSync(path));
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const raw: Record<string, unknown>[] = XLSX.utils.sheet_to_json(sheet, { defval: '' });
  return raw.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [norm(k), String(v).trim()])));
}

/** 열 이름이 파일 버전마다 조금씩 달라서, 포함된 글자로 찾는다 */
function pick(row: Row, ...keys: string[]): string {
  for (const k of keys) {
    const hit = Object.keys(row).find((h) => h.includes(k));
    if (hit && row[hit] !== '') return row[hit];
  }
  return '';
}

export function toRegion(row: Row): RegionRow | null {
  const code = pick(row, '행정구역코드');
  const sido = pick(row, '1단계');
  const sigungu = pick(row, '2단계');
  const dong = pick(row, '3단계');
  const nx = Number(pick(row, '격자X'));
  const ny = Number(pick(row, '격자Y'));
  if (!code || !sido || !dong || !Number.isFinite(nx) || !Number.isFinite(ny) || nx === 0) return null; // 읍·면·동 줄만 사용
  const lng = Number(pick(row, '경도(초/100)'));
  const lat = Number(pick(row, '위도(초/100)'));
  return {
    code,
    sido,
    sigungu: sigungu || sido, // 세종특별자치시처럼 2단계가 비어 있는 경우
    eupmyeondong: dong,
    nx,
    ny,
    lat: Number.isFinite(lat) && lat > 0 ? lat : null,
    lng: Number.isFinite(lng) && lng > 0 ? lng : null,
  };
}

const q = (s: string) => `'${s.replace(/'/g, "''")}'`;
const num = (n: number | null) => (n === null ? 'NULL' : String(n));

export function buildSql(regions: RegionRow[], supported: Set<string>): string {
  const out: string[] = ['-- 기상청 격자 엑셀에서 만든 regions 시드 (scripts/build-regions-sql.ts)', 'BEGIN;'];
  for (let i = 0; i < regions.length; i += 500) {
    const chunk = regions.slice(i, i + 500);
    out.push(
      'INSERT INTO regions (code, sido, sigungu, eupmyeondong, lat, lng, nx, ny, is_supported) VALUES',
      chunk
        .map((r) => `  (${q(r.code)}, ${q(r.sido)}, ${q(r.sigungu)}, ${q(r.eupmyeondong)}, ${num(r.lat)}, ${num(r.lng)}, ${r.nx}, ${r.ny}, ${supported.has(r.code)})`)
        .join(',\n'),
      'ON CONFLICT (code) DO UPDATE SET sido = EXCLUDED.sido, sigungu = EXCLUDED.sigungu, eupmyeondong = EXCLUDED.eupmyeondong,',
      '  lat = EXCLUDED.lat, lng = EXCLUDED.lng, nx = EXCLUDED.nx, ny = EXCLUDED.ny, is_supported = EXCLUDED.is_supported;',
    );
  }
  out.push('COMMIT;', '');
  return out.join('\n');
}

async function main() {
  const [input, output, ...rest] = process.argv.slice(2);
  if (!input || !output) {
    console.error('사용법: npx tsx scripts/build-regions-sql.ts <격자파일.xlsx|.csv> <출력.sql> [--supported 코드1,코드2]');
    process.exit(1);
  }
  const arg = (name: string) => { const i = rest.indexOf(name); return i >= 0 ? rest[i + 1] ?? '' : null; };
  const sido = arg('--sido');
  const supportedArg = arg('--supported');

  const rows = await readRows(input);
  const seen = new Set<string>();
  const regions = rows
    .map(toRegion)
    .filter((r): r is RegionRow => r !== null && (!sido || r.sido === sido) && !seen.has(r.code) && !!seen.add(r.code));
  const supported = new Set<string>(
    rest.includes('--supported-all') ? regions.map((r) => r.code) : (supportedArg ?? '').split(',').filter(Boolean),
  );
  writeFileSync(output, buildSql(regions, supported), 'utf8');
  console.log(`읍·면·동 ${regions.length}곳 → ${output} (시범 지역 ${[...supported].filter((c) => seen.has(c)).length}곳 표시)`);
  if (regions.length === 0) console.error('읽은 지역이 0곳이에요. 엑셀 열 이름(행정구역코드, 1단계, 2단계, 3단계, 격자 X, 격자 Y)을 확인하세요.');
}

if (/build-regions-sql\.ts$/.test(process.argv[1] ?? '')) main();
