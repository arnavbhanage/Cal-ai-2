import assert from 'node:assert/strict';
import test from 'node:test';
import { serializeCsv } from '../src/features/backup/csv.ts';

test('CSV preserves dates, zero and unknown nutrients and quotes text', () => {
  const csv = serializeCsv(['date', 'name', 'protein', 'fiber', 'notes'], [{
    date: '2026-11-28', name: 'Oats, "plain"', protein: null, fiber: 0, notes: 'Line one\nLine two',
  }]);
  assert.equal(csv, 'date,name,protein,fiber,notes\r\n2026-11-28,"Oats, ""plain""",,0,"Line one\nLine two"\r\n');
});

test('CSV treats formulas supplied in text fields as literal text', () => {
  assert.equal(serializeCsv(['name'], [{ name: ' =A1' }]), "name\r\n' =A1\r\n");
});
