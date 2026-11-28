import { openDatabase } from './database';

export async function createWorkoutTemplate(name: string, exerciseIds: number[]) {
  if (!name.trim() || exerciseIds.length === 0) throw new Error('Name and at least one exercise are required');
  const db = await openDatabase();
  let templateId = 0;
  await db.withExclusiveTransactionAsync(async (transaction) => {
    const result = await transaction.runAsync('INSERT INTO workout_templates(name) VALUES(?)', name.trim());
    templateId = result.lastInsertRowId;
    for (const [position, exerciseId] of exerciseIds.entries()) {
      await transaction.runAsync('INSERT INTO template_exercises(template_id,exercise_id,position) VALUES(?,?,?)', templateId, exerciseId, position);
    }
  });
  return templateId;
}

export type WorkoutTemplate = { id: number; name: string; exercise_count: number };

export async function listWorkoutTemplates() {
  const db = await openDatabase();
  return db.getAllAsync<WorkoutTemplate>(
    'SELECT t.id,t.name,COUNT(e.exercise_id) AS exercise_count FROM workout_templates t LEFT JOIN template_exercises e ON e.template_id=t.id GROUP BY t.id ORDER BY t.name',
  );
}

export async function renameWorkoutTemplate(id: number, name: string) {
  if (!name.trim()) throw new Error('Workout name is required');
  const db = await openDatabase();
  await db.runAsync('UPDATE workout_templates SET name=? WHERE id=?', name.trim(), id);
}

export async function completeWorkout(sessionId: number, finishedAt: string) {
  const db = await openDatabase();
  await db.runAsync('UPDATE workout_sessions SET finished_at=? WHERE id=? AND finished_at IS NULL', finishedAt, sessionId);
}
