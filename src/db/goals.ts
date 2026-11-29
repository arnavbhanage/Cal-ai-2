import { openDatabase } from './database';

export type GoalKind = 'calories' | 'protein' | 'carbs' | 'fat' | 'steps' | 'workouts' | 'weight';

export async function setPreference(key: string, value: string) {
  if (!key.trim()) throw new Error('Preference key is required');
  const db = await openDatabase();
  await db.runAsync('INSERT INTO preferences(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', key, value);
}

export async function getPreference(key: string) {
  const db = await openDatabase();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM preferences WHERE key=?', key);
  return row?.value ?? null;
}

export async function setGoal(kind: GoalKind, amount: number, effectiveDate: string) {
  if (kind === 'workouts' && (!Number.isInteger(amount) || amount < 1 || amount > 6)) {
    throw new Error('Enter a whole number from 1 to 6 workout days');
  }
  if (!Number.isFinite(amount) || amount < 0 || !/^\d{4}-\d{2}-\d{2}$/.test(effectiveDate)) throw new Error('Invalid goal');
  const db = await openDatabase();
  await db.runAsync('INSERT INTO goals(kind,amount,effective_date) VALUES(?,?,?) ON CONFLICT(kind,effective_date) DO UPDATE SET amount=excluded.amount', kind, amount, effectiveDate);
}

export async function getGoal(kind: GoalKind, localDate: string) {
  const db = await openDatabase();
  return db.getFirstAsync<{ amount: number; effective_date: string }>(
    'SELECT amount,effective_date FROM goals WHERE kind=? AND effective_date<=? ORDER BY effective_date DESC LIMIT 1',
    kind, localDate,
  );
}
