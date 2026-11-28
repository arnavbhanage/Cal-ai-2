import assert from 'node:assert/strict';
import test from 'node:test';
import { estimateCalories } from '../src/features/profile/calories.ts';

const base = { age: 30, weightKg: 70, heightCm: 170, formulaSex: 'male', activityLevel: 'sedentary', objective: 'maintain', weeklyChangeKg: 0 };

test('Mifflin–St Jeor and activity multiplier remain transparent', () => {
  const result = estimateCalories(base);
  assert.equal(result.eligible, true);
  assert.equal(result.bmr, 1618);
  assert.equal(result.tdee, 1941);
  assert.equal(result.target, 1941);
});
test('aggressive loss is limited to a 1000 kcal deficit and a floor', () => {
  const result = estimateCalories({ ...base, objective: 'lose', weeklyChangeKg: 1 });
  assert.equal(result.eligible, true);
  assert.equal(result.adjustment, -1000);
  assert.equal(result.target, 1500);
  assert.equal(result.limited, true);
});
test('does not recommend an adult formula target for under-18 users or unspecified formula', () => {
  assert.equal(estimateCalories({ ...base, age: 17 }).eligible, false);
  assert.equal(estimateCalories({ ...base, formulaSex: 'unspecified' }).eligible, false);
});
