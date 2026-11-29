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

export async function listSavedFoods() {
  const db = await openDatabase();
  return db.getAllAsync<FoodServing & { name: string; favorite: number }>(
    'SELECT s.*,f.name,f.favorite FROM food_servings s JOIN foods f ON f.id=s.food_id ORDER BY f.favorite DESC,f.name',
  );
}

export async function setFoodFavorite(foodId: number, favorite: boolean) {
  const db = await openDatabase();
  await db.runAsync('UPDATE foods SET favorite=? WHERE id=?', favorite ? 1 : 0, foodId);
}

export async function updateSavedFood(foodId: number, servingId: number, name: string, serving: Omit<FoodServing, 'id' | 'food_id'>) {
  const amounts = [serving.calories, serving.protein, serving.carbs, serving.fat, serving.fiber];
  if (!name.trim() || !serving.label.trim() || amounts.some(value => value !== null && (!Number.isFinite(value) || value < 0))) throw new Error('Check the food name, serving and nutrients.');
  const db = await openDatabase();
  await db.withExclusiveTransactionAsync(async (transaction) => {
    await transaction.runAsync('UPDATE foods SET name=? WHERE id=?', name.trim(), foodId);
    const updated = await transaction.runAsync('UPDATE food_servings SET label=?,grams=?,calories=?,protein=?,carbs=?,fat=?,fiber=? WHERE id=? AND food_id=?', serving.label.trim(), serving.grams, serving.calories, serving.protein, serving.carbs, serving.fat, serving.fiber, servingId, foodId);
    if (updated.changes !== 1) throw new Error('The saved food no longer exists.');
  });
}

export async function deleteSavedFood(foodId: number) {
  const db = await openDatabase();
  await db.runAsync('DELETE FROM foods WHERE id=?', foodId);
}
