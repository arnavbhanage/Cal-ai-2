import assert from 'node:assert/strict';
import test from 'node:test';
import { parseRecognition } from '../src/features/scanner/parseRecognition.ts';

test('accepts a food with uncertain portion', () => {
  assert.deepEqual(parseRecognition({ foods: [{ name: ' Dal ', estimatedGrams: null, details: 'oil may be present' }] }), [
    { name: 'Dal', estimatedGrams: null, details: 'oil may be present' },
  ]);
});

test('rejects malformed food and portion responses', () => {
  assert.throws(() => parseRecognition({ foods: [{ name: '', estimatedGrams: 100 }] }));
  assert.throws(() => parseRecognition({ foods: [{ name: 'Rice', estimatedGrams: -1 }] }));
  assert.throws(() => parseRecognition({ items: [] }));
  assert.throws(() => parseRecognition({ foods: [] }), /No foods were recognized/);
  assert.throws(() => parseRecognition({ foods: Array(21).fill({ name: 'Rice', estimatedGrams: 100 }) }), /too many foods/);
  assert.throws(() => parseRecognition({ foods: [{ name: 'Rice', estimatedGrams: 10001 }] }), /invalid portion/);
});
