import { openDatabase } from './database';

export async function recordWeight(localDate: string, kilograms: number) {
  if (!Number.isFinite(kilograms) || kilograms <= 0) throw new Error('Invalid weight');
  const db = await openDatabase();
  await db.runAsync('INSERT INTO weight_entries(local_date,kilograms) VALUES(?,?) ON CONFLICT(local_date) DO UPDATE SET kilograms=excluded.kilograms, recorded_at=CURRENT_TIMESTAMP', localDate, kilograms);
}

export async function recordSteps(localDate: string, steps: number, source: 'manual' | 'health_connect', syncedAt?: string) {
  if (!Number.isSafeInteger(steps) || steps < 0) throw new Error('Invalid steps');
  const db = await openDatabase();
  await db.runAsync('INSERT INTO step_days(local_date,steps,source,synced_at) VALUES(?,?,?,?) ON CONFLICT(local_date) DO UPDATE SET steps=excluded.steps, source=excluded.source, synced_at=excluded.synced_at', localDate, steps, source, syncedAt ?? null);
}
