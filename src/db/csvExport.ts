import { serializeCsv } from '../features/backup/csv';
import { openDatabase } from './database';

const exports = [
  { name: 'meals', table: 'meal_entries', columns: ['local_date', 'meal', 'food_name', 'serving_label', 'quantity', 'calories', 'protein', 'carbs', 'fat', 'fiber', 'source', 'notes'], order: 'local_date, id' },
  { name: 'weight', table: 'weight_entries', columns: ['local_date', 'kilograms', 'recorded_at'], order: 'local_date' },
  { name: 'workouts', table: 'workout_group_logs', columns: ['local_date', 'muscle_group'], order: 'local_date, muscle_group' },
  { name: 'goals', table: 'goals', columns: ['effective_date', 'kind', 'amount'], order: 'effective_date, kind' },
  { name: 'distance', table: 'distance_days', columns: ['local_date', 'meters'], order: 'local_date' },
] as const;

export async function exportCsvFiles() {
  const db = await openDatabase();
  const files: { name: string; contents: string }[] = [];
  await db.withExclusiveTransactionAsync(async transaction => {
    for (const { name, table, columns, order } of exports) {
      const rows = await transaction.getAllAsync<Record<string, string | number | null>>(
        `SELECT ${columns.join(', ')} FROM ${table} ORDER BY ${order}`,
      );
      files.push({ name, contents: serializeCsv(columns, rows) });
    }
    // Match the Activity screen: a synced total takes precedence over manual steps.
    const steps = await transaction.getAllAsync<Record<string, string | number | null>>(
      `SELECT local_date, steps, source, synced_at FROM step_days
       UNION ALL
       SELECT local_date, steps, 'manual', NULL FROM manual_step_days m
       WHERE NOT EXISTS (SELECT 1 FROM step_days h WHERE h.local_date = m.local_date)
       ORDER BY local_date`,
    );
    files.push({ name: 'steps', contents: serializeCsv(['local_date', 'steps', 'source', 'synced_at'], steps) });
  });
  return files;
}
