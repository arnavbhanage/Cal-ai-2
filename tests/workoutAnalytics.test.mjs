import assert from 'node:assert/strict';
import test from 'node:test';
import { classifyDay, personalRecords, strengthProgression, workoutAdherence, workoutStreak } from '../src/features/workout/analytics.ts';

const day = (local_date, status = 'scheduled', completed = false) => ({ id: 1, local_date, template_id: 1, template_name: 'Full body', status, completed, completed_on: completed ? local_date : null, rescheduled_to: null });

test('future, today, and rest days never count as missed', () => {
  assert.equal(classifyDay(day('2026-11-28'), '2026-11-28'), 'today');
  assert.equal(classifyDay(day('2026-11-29'), '2026-11-28'), 'future');
  assert.equal(classifyDay(day('2026-11-27', 'rest'), '2026-11-28'), 'rest');
  assert.equal(classifyDay(day('2026-11-27'), '2026-11-28'), 'missed');
});
test('adherence excludes rest, reschedules, today and future', () => {
  const days = [day('2026-11-20', 'scheduled', true), day('2026-11-21'), day('2026-11-22', 'skipped'), day('2026-11-23', 'rest'), day('2026-11-24', 'rescheduled'), day('2026-11-28'), day('2026-11-29')];
  assert.deepEqual(workoutAdherence(days, '2026-11-28'), { completed: 1, missed: 1, skipped: 1, scheduled: 3, rate: 1 / 3 });
  assert.equal(workoutStreak(days, '2026-11-28'), 0);
  assert.equal(workoutAdherence([], '2026-11-28').rate, null);
});
test('historical set corrections recalculate records and working volume', () => {
  const sets = [
    { exercise_id: 1, exercise_name: 'Squat', local_date: '2026-11-20', weight: 60, reps: 5, warmup: 0 },
    { exercise_id: 1, exercise_name: 'Squat', local_date: '2026-11-21', weight: 80, reps: 3, warmup: 0 },
    { exercise_id: 1, exercise_name: 'Squat', local_date: '2026-11-21', weight: 20, reps: 10, warmup: 1 },
  ];
  assert.deepEqual(strengthProgression(sets, 1).map(point => point.volume), [300, 240]);
  assert.deepEqual(personalRecords(sets, 1).filter(record => record.kind === 'weight').map(record => record.value), [60, 80]);
  sets[0].weight = 90;
  assert.deepEqual(personalRecords(sets, 1).filter(record => record.kind === 'weight').map(record => record.value), [90]);
});
