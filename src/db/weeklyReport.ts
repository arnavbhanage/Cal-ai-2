import { openDatabase } from './database';
import { listStepDays } from './activity';
import { listWorkoutDays, listStrengthSets } from './workoutAnalytics';
import { listWorkoutGroups } from './workoutGroups';
import { getGoal } from './goals';
import type { WeightPoint } from './dashboard';

export type NutritionDay = { local_date: string; calories: number; protein: number | null; meals: number; protein_known: number };
export async function loadWeeklyReport(start: string, end: string) {
  const db = await openDatabase();
  const [nutrition, steps, workouts, weights, sets, completed, workoutLog, workoutGoal] = await Promise.all([
    db.getAllAsync<NutritionDay>(`SELECT local_date,SUM(calories) AS calories,SUM(protein) AS protein,COUNT(*) AS meals,
      SUM(CASE WHEN protein IS NOT NULL THEN 1 ELSE 0 END) AS protein_known
      FROM meal_entries WHERE local_date BETWEEN ? AND ? GROUP BY local_date ORDER BY local_date`, start, end),
    listStepDays(start, end),
    listWorkoutDays(start, end),
    db.getAllAsync<WeightPoint>('SELECT local_date,kilograms FROM weight_entries WHERE local_date<=? ORDER BY local_date', end),
    listStrengthSets(),
    db.getFirstAsync<{ count: number }>("SELECT COUNT(*) AS count FROM workout_sessions WHERE finished_at IS NOT NULL AND date(finished_at,'localtime') BETWEEN ? AND ?", start, end),
    listWorkoutGroups(start, end),
    getGoal('workouts', end),
  ]);
  return { nutrition, steps, workouts, weights, sets, completed: completed?.count ?? 0, workoutLog, workoutGoal: workoutGoal?.amount ?? null };
}
