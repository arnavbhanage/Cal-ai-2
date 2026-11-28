import assert from 'node:assert/strict';
import test from 'node:test';
import { stepTrends } from '../src/features/activity/stepTrends.ts';

test('step trends use observed days and each day’s effective goal', () => {
  const result = stepTrends([
    { local_date: '2026-11-25', steps: 8000, goal: 8000 },
    { local_date: '2026-11-26', steps: 7000, goal: 8000 },
    { local_date: '2026-11-28', steps: 9000, goal: 9000 },
  ], '2026-11-28');
  assert.equal(result.average, 8000);
  assert.equal(result.completionRate, 2 / 3);
  assert.equal(result.currentStreak, 1);
  assert.equal(result.longestStreak, 1);
});

test('missing days break streaks and days without goals do not count toward completion', () => {
  const result = stepTrends([
    { local_date: '2026-11-23', steps: 10000, goal: 9000 },
    { local_date: '2026-11-24', steps: 10000, goal: 9000 },
    { local_date: '2026-11-26', steps: 5000, goal: null },
  ], '2026-11-28');
  assert.equal(result.eligible, 2);
  assert.equal(result.longestStreak, 2);
  assert.equal(result.currentStreak, 0);
});
