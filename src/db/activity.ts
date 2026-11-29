import { openDatabase } from './database';

export type StepDay = { local_date: string; steps: number; source: 'manual' | 'health_connect'; synced_at: string | null; goal: number | null };

export async function recordWeight(localDate: string, kilograms: number) {
  if (!Number.isFinite(kilograms) || kilograms <= 0) throw new Error('Invalid weight');
  const db = await openDatabase();
  await db.runAsync('INSERT INTO weight_entries(local_date,kilograms) VALUES(?,?) ON CONFLICT(local_date) DO UPDATE SET kilograms=excluded.kilograms, recorded_at=CURRENT_TIMESTAMP', localDate, kilograms);
}
export async function deleteWeight(localDate: string) {
  const db = await openDatabase();
  await db.runAsync('DELETE FROM weight_entries WHERE local_date=?', localDate);
}

export async function recordSteps(localDate: string, steps: number, source: 'manual' | 'health_connect', syncedAt?: string) {
  const parsed = new Date(`${localDate}T12:00:00`);
  const validDate = !Number.isNaN(parsed.getTime()) && [parsed.getFullYear(), String(parsed.getMonth() + 1).padStart(2, '0'), String(parsed.getDate()).padStart(2, '0')].join('-') === localDate;
  if (!validDate || !Number.isSafeInteger(steps) || steps < 0) throw new Error('Invalid step entry');
  const db = await openDatabase();
  if (source === 'manual') {
    await db.runAsync('INSERT INTO manual_step_days(local_date,steps) VALUES(?,?) ON CONFLICT(local_date) DO UPDATE SET steps=excluded.steps,recorded_at=CURRENT_TIMESTAMP', localDate, steps);
  } else {
    if (!syncedAt) throw new Error('Sync timestamp required');
    await db.runAsync("INSERT INTO step_days(local_date,steps,source,synced_at) VALUES(?,?,'health_connect',?) ON CONFLICT(local_date) DO UPDATE SET steps=excluded.steps,source='health_connect',synced_at=excluded.synced_at", localDate, steps, syncedAt);
  }
}

export async function listStepDays(from: string, to: string) {
  const db = await openDatabase();
  return db.getAllAsync<StepDay>(
    `SELECT dates.local_date,COALESCE(h.steps,m.steps) AS steps,
      CASE WHEN h.local_date IS NOT NULL THEN 'health_connect' ELSE 'manual' END AS source,
      h.synced_at,
      (SELECT amount FROM goals WHERE kind='steps' AND effective_date<=dates.local_date ORDER BY effective_date DESC LIMIT 1) AS goal
     FROM (SELECT local_date FROM step_days UNION SELECT local_date FROM manual_step_days) dates
     LEFT JOIN step_days h ON h.local_date=dates.local_date
     LEFT JOIN manual_step_days m ON m.local_date=dates.local_date
     WHERE dates.local_date BETWEEN ? AND ? ORDER BY dates.local_date DESC`, from, to,
  );
}

export async function lastStepSync() {
  const db = await openDatabase();
  const row = await db.getFirstAsync<{ synced_at: string | null }>('SELECT MAX(synced_at) AS synced_at FROM step_days');
  return row?.synced_at ?? null;
}

export async function recordDistance(date: string, meters: number) {
  if (!Number.isFinite(meters) || meters < 0) throw new Error('Invalid recorded distance');
  const db = await openDatabase();
  await db.runAsync('INSERT INTO distance_days(local_date,meters) VALUES(?,?) ON CONFLICT(local_date) DO UPDATE SET meters=excluded.meters', date, meters);
}

export async function listDistanceDays(from: string, to: string) {
  const db = await openDatabase();
  return db.getAllAsync<{ local_date: string; meters: number }>(
    'SELECT local_date, meters FROM distance_days WHERE local_date BETWEEN ? AND ? ORDER BY local_date',
    from, to,
  );
}
