import assert from 'node:assert/strict';
import test from 'node:test';
import { per100g, scaleServing } from '../src/features/nutrition/serving.ts';

const serving = { calories: 120, protein: null, carbs: 8, fat: 2.5, fiber: null };

test('scales a serving while preserving unknown nutrients', () => {
  assert.deepEqual(scaleServing(serving, 1.5), {
    calories: 180, protein: null, carbs: 12, fat: 3.75, fiber: null,
  });
});

test('converts a 60 g serving to 100 g', () => {
  assert.deepEqual(per100g(serving, 60, 100), {
    calories: 200, protein: null, carbs: 13.33, fat: 4.17, fiber: null,
  });
});
