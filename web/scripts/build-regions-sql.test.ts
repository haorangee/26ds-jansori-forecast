// 실행: npx tsx --test scripts/*.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSql, parseCsv, toRegion } from './build-regions-sql';

type RegionRow = NonNullable<ReturnType<typeof toRegion>>;

const csv = '﻿구분,행정구역코드,1단계,2단계,3단계,격자 X,격자 Y,경도(시),경도(분),경도(초),위도(시),위도(분),위도(초),경도(초/100),위도(초/100),위치업데이트\n'
  + 'kor,1100000000,서울특별시,,,60,127,126,58,48.03,37,33,42.86,126.980008,37.563569,\n'
  + 'kor,1129000000,서울특별시,성북구,,61,127,127,1,,37,35,,127.0167,37.5894,\n'
  + 'kor,1129071000,서울특별시,성북구,안암동,61,127,127,1,47.5,37,35,9.6,127.029861,37.586000,\n'
  + 'kor,3611051000,세종특별자치시,,한솔동,66,103,127,15,,36,28,,127.2563,36.4800,\n'
  + 'kor,1111051500,서울특별시,종로구,"청운효자동",60,127,126,58,,37,35,,126.9706,37.5841,\n';

test('읍·면·동 줄만 읽고, 세종처럼 2단계가 비면 시도명을 쓴다', () => {
  const rows = parseCsv(csv).map(toRegion).filter(Boolean);
  assert.equal(rows.length, 3);
  assert.deepEqual(rows[0], { code: '1129071000', sido: '서울특별시', sigungu: '성북구', eupmyeondong: '안암동', nx: 61, ny: 127, lat: 37.586, lng: 127.029861 });
  assert.equal(rows[1]!.sigungu, '세종특별자치시');
});

test('SQL에 시범 지역 표시와 ON CONFLICT 포함', () => {
  const rows = parseCsv(csv).map(toRegion).filter((r): r is RegionRow => r !== null);
  const sql = buildSql(rows, new Set(['1129071000']));
  assert.match(sql, /'1129071000', '서울특별시', '성북구', '안암동', 37\.586, 127\.029861, 61, 127, true\)/);
  assert.match(sql, /ON CONFLICT \(code\) DO UPDATE/);
});
