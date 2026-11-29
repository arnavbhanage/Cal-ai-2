import { openDatabase } from './database';
import type { Nutrients } from './foods';

export type Meal = 'breakfast' | 'lunch' | 'dinner' | 'snacks';
export type MealEntry = Nutrients & {
  id: number;
  local_date: string;
  meal: Meal;
  food_name: string;
  serving_label: string;
  quantity: number;
  source: string;
  notes: string | null;
};

export async function addMealEntry(entry: Omit<MealEntry, 'id'>) {
  if (!entry.food_name.trim() || !Number.isFinite(entry.quantity) || entry.quantity <= 0) throw new Error('Invalid meal entry');
  const db = await openDatabase();
  const result = await db.runAsync(
    'INSERT INTO meal_entries(local_date,meal,food_name,serving_label,quantity,calories,protein,carbs,fat,fiber,source,notes) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',
    entry.local_date, entry.meal, entry.food_name.trim(), entry.serving_label, entry.quantity,
    entry.calories, entry.protein, entry.carbs, entry.fat, entry.fiber, entry.source, entry.notes,
  );
  return result.lastInsertRowId;
}

export async function addMealEntries(entries: Omit<MealEntry, 'id'>[]) {
  if (entries.length === 0 || entries.some((entry) => !entry.food_name.trim() || !Number.isFinite(entry.calories) || entry.calories < 0)) {
    throw new Error('Invalid meal entries');
  }
  const db = await openDatabase();
  await db.withExclusiveTransactionAsync(async (transaction) => {
    for (const entry of entries) {
      await transaction.runAsync(
        'INSERT INTO meal_entries(local_date,meal,food_name,serving_label,quantity,calories,protein,carbs,fat,fiber,source,notes) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',
        entry.local_date, entry.meal, entry.food_name.trim(), entry.serving_label, entry.quantity,
        entry.calories, entry.protein, entry.carbs, entry.fat, entry.fiber, entry.source, entry.notes,
      );
    }
  });
}

export async function mealsForDate(localDate: string) {
  const db = await openDatabase();
  return db.getAllAsync<MealEntry>('SELECT * FROM meal_entries WHERE local_date=? ORDER BY id', localDate);
}

export async function deleteMealEntry(id: number) {
  const db = await openDatabase();
  await db.runAsync('DELETE FROM meal_entries WHERE id=?', id);
}

export async function updateMealEntry(id: number, entry: Omit<MealEntry, 'id'>) {
  if (!entry.food_name.trim() || !Number.isFinite(entry.quantity) || entry.quantity <= 0) throw new Error('Invalid meal entry');
  const db = await openDatabase();
  await db.runAsync(
    'UPDATE meal_entries SET local_date=?,meal=?,food_name=?,serving_label=?,quantity=?,calories=?,protein=?,carbs=?,fat=?,fiber=?,source=?,notes=? WHERE id=?',
    entry.local_date, entry.meal, entry.food_name.trim(), entry.serving_label, entry.quantity,
    entry.calories, entry.protein, entry.carbs, entry.fat, entry.fiber, entry.source, entry.notes, id,
  );
}

export async function duplicateMealEntry(id: number, targetDate: string) {
  const db = await openDatabase();
  const source = await db.getFirstAsync<MealEntry>('SELECT * FROM meal_entries WHERE id=?', id);
  if (!source) throw new Error('Meal entry not found');
  return addMealEntry({ ...source, local_date: targetDate });
}

export async function duplicateMeal(meal: Meal, sourceDate: string, targetDate: string) {
  if (sourceDate === targetDate) throw new Error('Choose a different date');
  const db = await openDatabase();
  await db.runAsync(
    `INSERT INTO meal_entries(local_date,meal,food_name,serving_label,quantity,calories,protein,carbs,fat,fiber,source,notes)
     SELECT ?,meal,food_name,serving_label,quantity,calories,protein,carbs,fat,fiber,source,notes
     FROM meal_entries WHERE local_date=? AND meal=? ORDER BY id`,
    targetDate, sourceDate, meal,
  );
}
