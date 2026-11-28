import type { Nutrients } from '../../db/foods';

export function scaleServing(base: Nutrients, quantity: number): Nutrients {
  if (!Number.isFinite(quantity) || quantity <= 0) throw new Error('Quantity must be positive');
  const scale = (value: number | null) => value === null ? null : Math.round(value * quantity * 100) / 100;
  return {
    calories: scale(base.calories)!,
    protein: scale(base.protein),
    carbs: scale(base.carbs),
    fat: scale(base.fat),
    fiber: scale(base.fiber),
  };
}

export function per100g(base: Nutrients, servingGrams: number, grams: number): Nutrients {
  if (!Number.isFinite(servingGrams) || servingGrams <= 0) throw new Error('Serving weight must be positive');
  return scaleServing(base, grams / servingGrams);
}
