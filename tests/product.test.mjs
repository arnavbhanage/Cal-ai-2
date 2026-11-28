import assert from 'node:assert/strict';
import test from 'node:test';
import { parseProduct } from '../src/features/barcode/product.ts';

test('keeps missing nutrition unknown', () => {
  const product = parseProduct('8901234567890', { product: {
    product_name: '  Cereal ', brands: 'Example',
    nutriments: { 'energy-kcal_100g': 380, proteins_100g: 8 },
  } });
  assert.equal(product.name, 'Cereal');
  assert.equal(product.caloriesPer100g, 380);
  assert.equal(product.carbsPer100g, null);
  assert.equal(product.servingGrams, null);
});

test('handles a missing product', () => {
  assert.equal(parseProduct('8901234567890', { status: 'failure' }), null);
});
