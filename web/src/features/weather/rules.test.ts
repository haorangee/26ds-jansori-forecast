// 실행: npx tsx --test src/**/*.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { latestBaseTime, parseItems } from './kma';
import { evaluateFreeze, weatherCards, weatherSummary, hourlySeries } from './rules';
import { fromKst } from '@/lib/kst';

test('발표시각: 02:15 전에는 전날 23시, 이후에는 가장 최근 발표', () => {
  assert.deepEqual(latestBaseTime(fromKst(2026, 12, 5, 1, 30)), { baseDate: '20261204', baseTime: '2300' });
  assert.deepEqual(latestBaseTime(fromKst(2026, 12, 1, 2, 10)), { baseDate: '20261130', baseTime: '2300' });
  assert.deepEqual(latestBaseTime(fromKst(2026, 12, 5, 2, 15)), { baseDate: '20261205', baseTime: '0200' });
  assert.deepEqual(latestBaseTime(fromKst(2026, 12, 5, 21, 0)), { baseDate: '20261205', baseTime: '2000' });
  assert.deepEqual(latestBaseTime(fromKst(2027, 1, 1, 0, 5)), { baseDate: '20261231', baseTime: '2300' });
});

/** 20시 발표 기준, 21시부터 시간별 기온 + 다음 날 최저/최고를 가진 가짜 응답 */
function fakeItems(temps: number[], tmn: number, tmx: number) {
  const items = temps.map((t, i) => {
    const at = fromKst(2026, 12, 5, 21 + i);
    const k = new Date(at.getTime() + 9 * 3600_000);
    const ymd = `${k.getUTCFullYear()}${String(k.getUTCMonth() + 1).padStart(2, '0')}${String(k.getUTCDate()).padStart(2, '0')}`;
    return { baseDate: '20261205', baseTime: '2000', category: 'TMP', fcstDate: ymd, fcstTime: `${String(k.getUTCHours()).padStart(2, '0')}00`, fcstValue: String(t) };
  });
  items.push({ baseDate: '20261205', baseTime: '2000', category: 'TMN', fcstDate: '20261206', fcstTime: '0600', fcstValue: String(tmn) });
  items.push({ baseDate: '20261205', baseTime: '2000', category: 'TMX', fcstDate: '20261206', fcstTime: '1500', fcstValue: String(tmx) });
  return parseItems(items, 60, 127);
}

const now = fromKst(2026, 12, 5, 21, 0);

test('동파: 최저 -9°, 영하 14시간 → 주의 카드', () => {
  const temps = [-1, -3, -5, -7, -8, -9, -9, -9, -8, -6, -4, -2, -1, -1, 2, 3, 2, 1, 0, -1, -2, -3, -3, -4];
  const f = fakeItems(temps, -9, 3);
  const r = evaluateFreeze(f, now);
  assert.equal(r.level, 'warning');
  assert.equal(r.minTemp, -9);
  assert.equal(r.subZeroHours, 14);
  const cards = weatherCards(f, now);
  const freeze = cards.find((c) => c.topicKey === 'freeze_pipe');
  assert.ok(freeze);
  assert.match(freeze!.body!, /최저 -9°, 영하 14시간/);
});

test('동파: 최저 -11° → 높음, 한파(-12° 이하 아님)는 알림 수준', () => {
  const f = fakeItems(Array(24).fill(-11), -11, -2);
  assert.equal(evaluateFreeze(f, now).level, 'high');
  const cold = weatherCards(f, now).find((c) => c.topicKey === 'cold_wave');
  assert.equal(cold?.title, '내일 아침 따뜻하게 입기');
});

test('한파: 내일 아침 최저 -13° → 한파 대비 카드 + 배너 헤드라인', () => {
  const f = fakeItems(Array(24).fill(-6), -13, -4);
  const cold = weatherCards(f, now).find((c) => c.topicKey === 'cold_wave');
  assert.equal(cold?.title, '한파 대비하기');
  const s = weatherSummary(f, now);
  assert.equal(s.level, 'high');
  assert.match(s.headline, /최저 -13° 한파/);
});

test('포근한 날: 카드 없음, 배너는 안심 문구', () => {
  const f = fakeItems(Array(24).fill(5), 3, 10);
  assert.equal(weatherCards(f, now).length, 0);
  assert.equal(weatherSummary(f, now).headline, '오늘은 날씨 걱정 없어요');
  assert.equal(weatherSummary(f, now).level, 'none');
});

test('시간별 막대: 3시간 간격 6개', () => {
  const temps = [-4, -5, -6, -7, -7, -8, -9, -9, -9, -9, -9, -9, -8, -7, -6, -5, -4, -3, -2];
  const series = hourlySeries(fakeItems(temps, -9, 0), now);
  assert.deepEqual(series.map((s) => s.hour), [21, 0, 3, 6, 9, 12]);
  assert.deepEqual(series.map((s) => s.tmp), [-4, -7, -9, -9, -8, -5]);
});
