import { type GroupLog, type WorkoutGroup } from '../features/workout/groups';
import { openDatabase } from './database';

export async function listWorkoutGroups(start: string, end: string) {
  const db = await openDatabase();
  return db.getAllAsync<GroupLog>(
    'SELECT local_date, muscle_group FROM workout_group_logs WHERE local_date BETWEEN ? AND ? ORDER BY local_date, muscle_group',
    start, end,
  );
}

export async function saveWorkoutGroups(date: string, groups: readonly WorkoutGroup[]) {
  const db = await openDatabase();
  await db.withExclusiveTransactionAsync(async transaction => {
    await transaction.runAsync('DELETE FROM workout_group_logs WHERE local_date = ?', date);
    for (const group of groups) {
      await transaction.runAsync('INSERT INTO workout_group_logs(local_date, muscle_group) VALUES (?, ?)', date, group);
    }
  });
}
