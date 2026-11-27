import assert from 'node:assert/strict';
import test from 'node:test';
import { localDay } from '../src/core/localDay.ts';

const cases = [
  ['Asia/Kolkata', '2026-12-31T18:29:59.999Z', '2026-12-31', '2026-12-30T18:30:00Z', '2026-12-31T18:30:00Z'],
  ['Asia/Kolkata', '2026-12-31T18:30:00Z', '2027-01-01', '2026-12-31T18:30:00Z', '2027-01-01T18:30:00Z'],
  ['America/New_York', '2026-03-08T09:00:00Z', '2026-03-08', '2026-03-08T05:00:00Z', '2026-03-09T04:00:00Z'],
  ['America/New_York', '2026-11-01T06:30:00Z', '2026-11-01', '2026-11-01T04:00:00Z', '2026-11-02T05:00:00Z'],
  ['America/Sao_Paulo', '2018-11-04T12:00:00Z', '2018-11-04', '2018-11-04T03:00:00Z', '2018-11-05T02:00:00Z'],
];

for (const [zone, timestamp, date, start, end] of cases) {
  test(`${zone} at ${timestamp}`, () => {
    const originalZone = process.env.TZ;
    try {
      process.env.TZ = zone;
      const actual = localDay(new Date(timestamp));
      assert.equal(actual.date, date);
      assert.deepEqual(actual.start, new Date(start));
      assert.deepEqual(actual.end, new Date(end));
    } finally {
      if (originalZone === undefined) delete process.env.TZ;
      else process.env.TZ = originalZone;
    }
  });
}

test('rejects invalid dates', () => {
  assert.throws(() => localDay(new Date(NaN)), RangeError);
});
