import assert from 'node:assert/strict';
import test from 'node:test';
import { findFoodReference } from '../src/features/nutrition/references.ts';
import { per100g } from '../src/features/nutrition/serving.ts';

test('offline references use the stated food and keep absent measurements unknown', () => {
  const roti = findFoodReference('  CHAPATI ');
  assert.equal(roti.source, 'Katori');
  assert.equal(per100g(roti.per100g, 100, 40).calories, 102);
  assert.equal(roti.per100g.fiber, null);
  const banana = findFoodReference('ripe banana');
  assert.equal(banana.source, 'USDA FoodData Central');
  assert.equal(banana.per100g.fiber, 1.7);
  assert.equal(findFoodReference('Banana milkshake'), null);
});
