import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const feedbackTime = require('../js/feedback-time.js');

test('日本時間の午前0時を日付の境界にする', function () {
  assert.equal(feedbackTime.getJstDateKey(new Date('2026-12-03T14:59:59.999Z')), '2026-12-03');
  assert.equal(feedbackTime.getJstDateKey(new Date('2026-12-03T15:00:00.000Z')), '2026-12-04');
  assert.equal(feedbackTime.getJstDateKey(new Date('2026-12-31T14:59:59.999Z')), '2026-12-31');
  assert.equal(feedbackTime.getJstDateKey(new Date('2026-12-31T15:00:00.000Z')), '2027-01-01');
});

test('上限メッセージの次回日付は、受理された日付の翌日にする', function () {
  assert.equal(
    feedbackTime.createLimitMessage('2026-12-03'),
    '本日の投稿上限（3件）に達しました。次回のリセットは12月4日 午前0時（日本時間）です。'
  );
  assert.equal(feedbackTime.formatNextResetLabel('2026-12-31'), '1月1日');
});
