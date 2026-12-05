// 실행: npx tsx --test src/**/*.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { selectTodayCards } from './select';
import type { CardDraft } from './card';

const c = (category: CardDraft['category'], topicKey: CardDraft['topicKey'], priority: number): CardDraft =>
  ({ category, topicKey, title: topicKey, priority });

test('의·식·주 하나씩 골고루, 점수 순', () => {
  const out = selectTodayCards([
    c('home', 'freeze_pipe', 120), c('home', 'cold_wave', 60), c('health', 'home_training', 30),
    c('food', 'good_price_store', 50), c('health', 'health_checkup', 100),
  ]);
  assert.deepEqual(out.map((x) => x.topicKey), ['freeze_pipe', 'health_checkup', 'good_price_store']);
});

test('안전·마감 카드가 많으면 카테고리보다 우선', () => {
  const out = selectTodayCards([
    c('home', 'freeze_pipe', 130), c('home', 'cold_wave', 120), c('home', 'heat_wave', 120), c('food', 'good_price_store', 50),
  ]);
  assert.deepEqual(out.map((x) => x.topicKey), ['freeze_pipe', 'cold_wave', 'heat_wave']);
});

test('카드가 3개보다 적으면 있는 만큼만', () => {
  assert.equal(selectTodayCards([c('health', 'home_training', 30)]).length, 1);
  assert.equal(selectTodayCards([]).length, 0);
});
