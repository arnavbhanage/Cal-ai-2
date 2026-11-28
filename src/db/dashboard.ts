import { openDatabase } from './database';
import { localDay } from '../core/localDay';
import { getGoal } from './goals';
import { listStepDays } from './activity';
import { listWorkoutDays } from './workoutAnalytics';

export type WeightPoint = { local_date: string; kilograms: number };
export type NutritionToday = { calories: number | null; protein: number | null; carbs: number | null; fat: number | null; meal_count: number; unknown_protein: number; unknown_carbs: number; unknown_fat: number };

export async function loadDashboard(today: string, weekStart: string) {
  const db = await openDatabase();
  const [nutrition, weights, steps, workoutDays, completedWorkouts, calorieGoal, proteinGoal, stepGoal] = await Promise.all([
    db.getFirstAsync<NutritionToday>(
      `SELECT SUM(calories) AS calories,SUM(protein) AS protein,SUM(carbs) AS carbs,SUM(fat) AS fat,
       COUNT(*) AS meal_count,SUM(CASE WHEN protein IS NULL THEN 1 ELSE 0 END) AS unknown_protein,
       SUM(CASE WHEN carbs IS NULL THEN 1 ELSE 0 END) AS unknown_carbs,
       SUM(CASE WHEN fat IS NULL THEN 1 ELSE 0 END) AS unknown_fat FROM meal_entries WHERE local_date=?`, today,
    ),
    db.getAllAsync<WeightPoint>('SELECT local_date,kilograms FROM weight_entries ORDER BY local_date'),
    listStepDays(today, today),
    listWorkoutDays('0000-01-01', today),
    db.getFirstAsync<{ count: number }>("SELECT COUNT(*) AS count FROM workout_sessions WHERE finished_at IS NOT NULL AND date(finished_at,'localtime') BETWEEN ? AND ?", weekStart, today),
    getGoal('calories', today), getGoal('protein', today), getGoal('steps', today),
  ]);
  return {
    nutrition: nutrition ?? { calories: null, protein: null, carbs: null, fat: null, meal_count: 0, unknown_protein: 0, unknown_carbs: 0, unknown_fat: 0 },
    weights, steps: steps[0] ?? null, workoutDays, completedWorkouts: completedWorkouts?.count ?? 0,
    calorieGoal: calorieGoal?.amount ?? null, proteinGoal: proteinGoal?.amount ?? null, stepGoal: stepGoal?.amount ?? null,
  };
}

export async function setDailyStepGoal(amount: number) {
  if (!Number.isSafeInteger(amount) || amount < 1 || amount > 100000) throw new Error('Step goal must be between 1 and 100,000');
  const date = localDay(new Date()).date;
  const db = await openDatabase();
  await db.withExclusiveTransactionAsync(async tx => {
    await tx.runAsync('UPDATE user_profile SET step_goal=? WHERE id=1', amount);
    await tx.runAsync('INSERT INTO goals(kind,amount,effective_date) VALUES(?,?,?) ON CONFLICT(kind,effective_date) DO UPDATE SET amount=excluded.amount', 'steps', amount, date);
  });
}
