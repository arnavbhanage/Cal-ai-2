import assert from 'node:assert/strict';
import test from 'node:test';
import { cacheDailyStepReads } from '../src/features/activity/stepSync.ts';

test('partial refresh saves available days without erasing failed or missing days', async () => {
  const cache = new Map([['2026-11-26', 4200], ['2026-11-27', 5100]]);
  const dates = ['2026-11-26', '2026-11-27', '2026-11-28'].map(date => ({ date, day: new Date(date) }));
  const result = await cacheDailyStepReads(
    dates,
    async day => {
      const date = day.toISOString().slice(0, 10);
      if (date === '2026-11-26') throw new Error('Read failed');
      if (date === '2026-11-27') return null;
      return 6000;
    },
    async (date, steps) => { cache.set(date, steps); },
  );
  assert.equal(result.updated, 1);
  assert.equal(result.missing, 1);
  assert.equal(result.errors.length, 1);
  assert.deepEqual([...cache], [['2026-11-26', 4200], ['2026-11-27', 5100], ['2026-11-28', 6000]]);
});
