// 실행: npx tsx --test src/**/*.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeStreak, weekFlags } from './stats';

test('연속 기록: 오늘 포함 / 오늘 아직이면 어제부터', () => {
  assert.equal(computeStreak(['2026-12-10', '2026-12-11', '2026-12-12'], '2026-12-12'), 3);
  assert.equal(computeStreak(['2026-12-10', '2026-12-11'], '2026-12-12'), 2);
  assert.equal(computeStreak(['2026-12-09', '2026-12-11'], '2026-12-12'), 1);
  assert.equal(computeStreak([], '2026-12-12'), 0);
});

test('이번 주 월~일 (2026-12-12는 토요일)', () => {
  assert.deepEqual(weekFlags(['2026-12-07', '2026-12-09', '2026-12-12', '2026-12-06'], '2026-12-12'),
    [true, false, true, false, false, true, false]);
});
