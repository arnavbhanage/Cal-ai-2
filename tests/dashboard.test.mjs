import assert from 'node:assert/strict';
import test from 'node:test';
import { rollingWeight, weightSummary, weeklyWorkoutSummary } from '../src/features/dashboard/summary.ts';

test('weight trend uses logged measurements only and separates weeks', () => {
  const points = [
    { local_date: '2026-11-15', kilograms: 80 },
    { local_date: '2026-11-22', kilograms: 79 },
    { local_date: '2026-11-27', kilograms: 78 },
    { local_date: '2026-11-28', kilograms: 77 },
  ];
  const summary = weightSummary(points, '2026-11-28', 80);
  assert.equal(summary.current, 77);
  assert.equal(summary.change, -3);
  assert.equal(summary.weekAverage, 78);
  assert.equal(summary.previousWeekAverage, 80);
  assert.equal(summary.weeklyChange, -2);
  const rolling = rollingWeight(points);
  assert.equal(rolling.length, 4);
  assert.equal(rolling[1].rollingAverage, null);
  assert.equal(rolling[3].rollingAverage, 78);
});
test('today is not missed and rest days do not dilute adherence', () => {
  const day = (local_date, status, completed = false) => ({ id: 1, local_date, template_id: 1, template_name: 'Workout', status, completed, completed_on: null, rescheduled_to: null });
  const result = weeklyWorkoutSummary([
    day('2026-11-23', 'scheduled', true),
    day('2026-11-24', 'rest'),
    day('2026-11-25', 'scheduled'),
    day('2026-11-28', 'scheduled'),
  ], '2026-11-28', '2026-11-23', 1);
  assert.equal(result.completed, 1);
  assert.equal(result.missed, 1);
  assert.equal(result.adherence, 0.5);
});
