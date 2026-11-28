import assert from 'node:assert/strict';
import test from 'node:test';
import { weeklySummary } from '../src/features/activity/weeklySummary.ts';

test('weekly report separates logged days, incomplete protein, and prior weight', () => {
  const report = weeklySummary({
    nutrition: [
      { local_date: '2026-11-23', calories: 2000, protein: 100, meals: 2, protein_known: 1 },
      { local_date: '2026-11-24', calories: 1800, protein: null, meals: 1, protein_known: 0 },
    ],
    steps: [
      { local_date: '2026-11-23', steps: 8000, goal: 8000 },
      { local_date: '2026-11-24', steps: 4000, goal: 9000 },
    ],
    workouts: [], sets: [], completed: 1,
    weights: [
      { local_date: '2026-11-22', kilograms: 80 },
      { local_date: '2026-11-25', kilograms: 79.5 },
    ],
  }, '2026-11-23', '2026-11-28', '2026-11-28');
  assert.equal(report.calories, 1900);
  assert.equal(report.loggedDays, 2);
  assert.equal(report.protein, 100);
  assert.equal(report.proteinKnown, 1);
  assert.equal(report.meals, 3);
  assert.equal(report.averageSteps, 6000);
  assert.equal(report.achievedSteps, 1);
  assert.equal(report.weightChange, -0.5);
  assert.equal(report.adherence.rate, null);
});
