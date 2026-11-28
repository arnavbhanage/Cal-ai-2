import { openDatabase } from './database';
import type { MealEntry } from './diary';

export type NutritionDay = { local_date: string; calories: number; protein: number | null; carbs: number | null; fat: number | null; meal_count: number; protein_known: number; carbs_known: number; fat_known: number; calorie_goal: number | null };
export async function nutritionDays(from: string, to: string) {
  const db = await openDatabase();
  return db.getAllAsync<NutritionDay>(`SELECT m.local_date,SUM(m.calories) AS calories,SUM(m.protein) AS protein,SUM(m.carbs) AS carbs,SUM(m.fat) AS fat,
    COUNT(*) AS meal_count,SUM(m.protein IS NOT NULL) AS protein_known,SUM(m.carbs IS NOT NULL) AS carbs_known,SUM(m.fat IS NOT NULL) AS fat_known,
    (SELECT amount FROM goals WHERE kind='calories' AND effective_date<=m.local_date ORDER BY effective_date DESC LIMIT 1) AS calorie_goal
    FROM meal_entries m WHERE m.local_date BETWEEN ? AND ? GROUP BY m.local_date ORDER BY m.local_date`, from, to);
}
export async function recentMeals(limit = 12) {
  const db = await openDatabase();
  return db.getAllAsync<MealEntry>('SELECT * FROM meal_entries ORDER BY local_date DESC,id DESC LIMIT ?', limit);
}
