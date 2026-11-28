import { openDatabase } from './database';
import type { Nutrients } from './foods';

export type RecipeItem = Nutrients & { food_name: string; quantity: number };

export async function createRecipe(name: string, servings: number, items: RecipeItem[]) {
  if (!name.trim() || !Number.isFinite(servings) || servings <= 0 || items.length === 0) {
    throw new Error('Invalid recipe');
  }
  const db = await openDatabase();
  let recipeId = 0;
  await db.withExclusiveTransactionAsync(async (transaction) => {
    const result = await transaction.runAsync('INSERT INTO recipes(name,servings) VALUES(?,?)', name.trim(), servings);
    recipeId = result.lastInsertRowId;
    for (const [position, item] of items.entries()) {
      await transaction.runAsync(
        'INSERT INTO recipe_items(recipe_id,position,food_name,quantity,calories,protein,carbs,fat,fiber) VALUES(?,?,?,?,?,?,?,?,?)',
        recipeId, position, item.food_name, item.quantity, item.calories, item.protein, item.carbs, item.fat, item.fiber,
      );
    }
  });
  return recipeId;
}

export async function getRecipeItems(recipeId: number) {
  const db = await openDatabase();
  return db.getAllAsync<RecipeItem>('SELECT food_name,quantity,calories,protein,carbs,fat,fiber FROM recipe_items WHERE recipe_id=? ORDER BY position', recipeId);
}

export async function recipePerServing(recipeId: number) {
  const db = await openDatabase();
  const recipe = await db.getFirstAsync<{ servings: number }>('SELECT servings FROM recipes WHERE id=?', recipeId);
  if (!recipe) throw new Error('Recipe not found');
  const items = await getRecipeItems(recipeId);
  const total = (key: keyof Nutrients) => items.some((item) => item[key] === null)
    ? null
    : items.reduce((sum, item) => sum + (item[key] ?? 0) * item.quantity, 0) / recipe.servings;
  return {
    calories: total('calories')!,
    protein: total('protein'),
    carbs: total('carbs'),
    fat: total('fat'),
    fiber: total('fiber'),
  };
}
