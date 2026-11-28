import { openDatabase } from './database';

export type Exercise = { id: number; name: string; muscle_group: string | null; custom: number };

export async function searchExercises(query: string): Promise<Exercise[]> {
  const db = await openDatabase();
  const match = '%' + query.trim().replace(/[\\%_]/g, '\\$&') + '%';
  return db.getAllAsync<Exercise>(
    "SELECT id,name,muscle_group,custom FROM exercises WHERE name LIKE ? ESCAPE '\\' OR muscle_group LIKE ? ESCAPE '\\' ORDER BY custom DESC,name LIMIT 100",
    match, match,
  );
}

export async function createExercise(name: string, muscleGroup: string) {
  if (!name.trim()) throw new Error('Exercise name is required');
  const db = await openDatabase();
  const result = await db.runAsync(
    'INSERT INTO exercises(name,muscle_group,custom) VALUES(?,?,1)',
    name.trim(), muscleGroup.trim() || null,
  );
  return result.lastInsertRowId;
}
