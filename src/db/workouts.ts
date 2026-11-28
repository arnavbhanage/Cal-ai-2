import { openDatabase } from './database';

export async function createWorkoutTemplate(name: string, exerciseIds: number[]) {
  if (!name.trim()) throw new Error('Workout name is required');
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

export async function completeWorkout(sessionId: number, finishedAt: string) {
  const db = await openDatabase();
  await db.runAsync('UPDATE workout_sessions SET finished_at=? WHERE id=? AND finished_at IS NULL', finishedAt, sessionId);
}
