// 실행: npx tsx --test src/**/*.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { judge, toMinutes, formatClock } from './hours';
import { dutyDay, isHoliday, kstMinutes } from './holidays';
import { fromKst } from '@/lib/kst';

const at = (h: number, m = 0) => h * 60 + m;

test('HHMM 파싱', () => {
  assert.equal(toMinutes('0830'), 510);
  assert.equal(toMinutes('2400'), 1440);
  assert.equal(toMinutes('900'), 540);
  assert.equal(toMinutes(''), null);
  assert.equal(toMinutes('12:00'), null);
  assert.equal(formatClock(1440), '24:00');
  assert.equal(formatClock(1560), '익일 02:00');
});

test('영업 중 / 곧 마감 / 시작 전 / 종료', () => {
  const h = { start: '1300', end: '2230' };
  assert.equal(judge(h, at(14)).status, 'open');
  assert.equal(judge(h, at(14)).label, '22:30까지 영업');
  assert.equal(judge(h, at(22, 10)).status, 'closing');
  assert.equal(judge(h, at(22, 10)).label, '20분 후 마감');
  assert.equal(judge(h, at(10)).status, 'later');
  assert.equal(judge(h, at(10)).opensAt, '13:00');
  assert.equal(judge(h, at(22, 30)).status, 'closed');
});

test('영업시간이 없으면 오늘 휴무', () => {
  assert.deepEqual(judge({ start: undefined, end: undefined }, at(12)), { status: 'closed', label: '오늘 휴무' });
});

test('자정까지 / 자정 넘김', () => {
  assert.equal(judge({ start: '0830', end: '2400' }, at(23, 50)).status, 'closing');
  assert.equal(judge({ start: '1800', end: '0200' }, at(23)).label, '익일 02:00까지 영업');
  assert.equal(judge({ start: '0900', end: '2600' }, at(23)).closesAt, '익일 02:00');
});

test('공휴일과 요일 번호 (KST 기준)', () => {
  assert.equal(dutyDay(fromKst(2026, 12, 12, 14)), 6); // 토
  assert.equal(dutyDay(fromKst(2026, 12, 13, 9)), 7);  // 일
  assert.equal(dutyDay(fromKst(2026, 12, 14, 0, 30)), 1); // 월 새벽
  assert.equal(dutyDay(fromKst(2026, 12, 25, 12)), 8); // 성탄절(금)
  assert.equal(isHoliday(fromKst(2027, 2, 9)), true);   // 설 대체공휴일
  assert.equal(kstMinutes(fromKst(2026, 12, 12, 14, 5)), 845);
});
