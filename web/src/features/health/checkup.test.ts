// 실행: npx tsx --test src/**/*.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkupCard, checkupInfo, homeTrainingCard } from './checkup';
import { fromKst } from '@/lib/kst';

const dec5 = fromKst(2026, 12, 5, 21);

test('2026년: 짝수년생(2004) 대상, D-26, 마감 카드', () => {
  const info = checkupInfo(2004, 'female', dec5);
  assert.equal(info.eligibleThisYear, true);
  assert.equal(info.dday, 26);
  assert.equal(info.nextYear, 2028);
  assert.equal(info.cervicalScreening, true);
  const card = checkupCard(2004, 'female', dec5);
  assert.equal(card?.priority, 100);
  assert.match(card!.body!, /2026년 짝수년생 대상 · 12월 31일 마감 \(D-26\)/);
});

test('2026년: 홀수년생(2003)은 대상 아님, 다음은 2027년', () => {
  const info = checkupInfo(2003, 'male', dec5);
  assert.equal(info.eligibleThisYear, false);
  assert.equal(info.nextYear, 2027);
  assert.equal(checkupCard(2003, 'male', dec5), null);
});

test('20세 미만(2008년생)은 대상 아님, 20세가 되는 짝수 해가 다음', () => {
  const info = checkupInfo(2008, null, dec5);
  assert.equal(info.eligibleThisYear, false);
  assert.equal(info.nextYear, 2028);
});

test('연초에는 여유 카드(priority 30)', () => {
  const card = checkupCard(2004, null, fromKst(2026, 3, 2, 9));
  assert.equal(card?.priority, 30);
});

test('출생연도 없으면 카드 없음, 홈트는 날씨 나쁘면 위로', () => {
  assert.equal(checkupCard(null, null, dec5), null);
  assert.ok(homeTrainingCard(true).priority > homeTrainingCard(false).priority);
});
