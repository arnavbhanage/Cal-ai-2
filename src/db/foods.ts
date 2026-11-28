import { openDatabase } from './database';

export type Nutrients = {
  calories: number;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
  fiber: number | null;
};

export type FoodServing = Nutrients & {
  id: number;
  food_id: number;
  label: string;
  grams: number | null;
};

export async function createFood(name: string, serving: Omit<FoodServing, 'id' | 'food_id'>, brand?: string) {
  if (!name.trim() || !serving.label.trim() || !Number.isFinite(serving.calories) || serving.calories < 0) throw new Error('Invalid food');
  for (const value of [serving.protein, serving.carbs, serving.fat, serving.fiber]) {
    if (value !== null && (!Number.isFinite(value) || value < 0)) throw new Error('Invalid nutrient');
  }
  if (serving.grams !== null && (!Number.isFinite(serving.grams) || serving.grams <= 0)) throw new Error('Invalid serving weight');
  const db = await openDatabase();
  let foodId = 0;
  await db.withExclusiveTransactionAsync(async (transaction) => {
    const food = await transaction.runAsync('INSERT INTO foods(name,brand) VALUES(?,?)', name.trim(), brand?.trim() || null);
    foodId = food.lastInsertRowId;
    await transaction.runAsync(
      'INSERT INTO food_servings(food_id,label,grams,calories,protein,carbs,fat,fiber) VALUES(?,?,?,?,?,?,?,?)',
      foodId, serving.label.trim(), serving.grams, serving.calories, serving.protein, serving.carbs, serving.fat, serving.fiber,
    );
  });
  return foodId;
}

export async function getFoodServing(id: number) {
  const db = await openDatabase();
  return db.getFirstAsync<FoodServing>('SELECT * FROM food_servings WHERE id=?', id);
}
