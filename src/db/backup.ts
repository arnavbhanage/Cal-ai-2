import { openDatabase } from './database';

const backupTables = [
  'goals',
  'foods',
  'food_servings',
  'recipes',
  'recipe_ingredients',
  'recipe_items',
  'meal_entries',
  'exercises',
  'workout_templates',
  'template_exercises',
  'scheduled_workouts',
  'workout_sessions',
  'workout_group_logs',
  'exercise_sets',
  'weight_entries',
  'step_days',
  'manual_step_days',
  'distance_days',
  'notification_preferences',
  'barcode_products',
  'user_profile',
] as const;

type BackupRow = Record<string, string | number | null>;
type BackupTable = typeof backupTables[number] | 'preferences';
type Column = { name: string; type: string; notnull: number; pk: number };
const format = 'fitness-tracker-backup';
const version = 1;
const allTables = [...backupTables, 'preferences'] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseBackup(text: string) {
  let document: unknown;
  try {
    document = JSON.parse(text);
  } catch {
    throw new Error('Choose a valid Fitness Tracker JSON backup.');
  }
  if (!isRecord(document) || document.format !== format || document.version !== version || !isRecord(document.tables)) {
    throw new Error('This backup format or version is unsupported.');
  }
  const tables = document.tables;
  if (Object.keys(tables).some(name => !allTables.some(table => table === name))) {
    throw new Error('This backup contains unsupported tables.');
  }

  const entries = allTables.map(table => {
    // Older version-1 exports predate these tables.
    const addedAfterV1 = table === 'workout_group_logs' || table === 'distance_days';
    const rows = addedAfterV1 && !Object.hasOwn(tables, table) ? [] : tables[table];
    if (!Array.isArray(rows) || !rows.every(isRecord)) {
      throw new Error(`Missing or invalid records for ${table}.`);
    }
    return [table, rows] as const;
  });
  return new Map<BackupTable, Record<string, unknown>[]>(entries);
}

function validValue(column: Column, value: unknown) {
  if (value === null) return !column.notnull && !column.pk;
  if (column.type === 'TEXT') return typeof value === 'string';
  if (column.type === 'INTEGER') return typeof value === 'number' && Number.isSafeInteger(value);
  return typeof value === 'number' && Number.isFinite(value);
}

export async function restoreBackup(backup: ReturnType<typeof parseBackup>) {
  const db = await openDatabase();
  await db.withExclusiveTransactionAsync(async transaction => {
    for (const table of [...backupTables].reverse()) {
      await transaction.execAsync(`DELETE FROM ${table}`);
    }
    await transaction.runAsync('DELETE FROM preferences WHERE key = ?', 'theme_mode');

    for (const table of allTables) {
      const rows = backup.get(table) ?? [];
      if (!rows.length) continue;
      const columns = await transaction.getAllAsync<Column>(`PRAGMA table_info(${table})`);
      const names = columns.map(column => column.name);
      const placeholders = names.map(() => '?').join(', ');
      const statement = await transaction.prepareAsync(
        `INSERT INTO ${table} (${names.join(', ')}) VALUES (${placeholders})`,
      );
      try {
        for (const row of rows) {
          if (Object.keys(row).length !== columns.length || columns.some(column => !validValue(column, row[column.name]))) {
            throw new Error(`Invalid record in ${table}.`);
          }
          if (table === 'preferences' && (row.key !== 'theme_mode' || (row.value !== 'dark' && row.value !== 'light'))) {
            throw new Error('Invalid appearance setting in backup.');
          }
          try {
            await statement.executeAsync(names.map(name => row[name]) as (string | number | null)[]);
          } catch {
            throw new Error(`A record in ${table} conflicts with the database rules.`);
          }
        }
      } finally {
        await statement.finalizeAsync();
      }
    }
    if (await transaction.getFirstAsync('PRAGMA foreign_key_check')) {
      throw new Error('The backup contains records with missing references.');
    }
  });
}

export async function exportBackup() {
  const db = await openDatabase();
  const tables: Record<string, BackupRow[]> = {};

  await db.withExclusiveTransactionAsync(async transaction => {
    for (const table of backupTables) {
      tables[table] = await transaction.getAllAsync<BackupRow>(`SELECT * FROM ${table}`);
    }
    tables.preferences = await transaction.getAllAsync<BackupRow>(
      'SELECT key, value FROM preferences WHERE key = ?',
      'theme_mode',
    );
  });

  return JSON.stringify({
    format,
    version,
    exportedAt: new Date().toISOString(),
    tables,
  }, null, 2);
}
