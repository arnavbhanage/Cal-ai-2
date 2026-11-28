import type { MealEntry } from '../../db/diary';
import type { Nutrients } from '../../db/foods';

export function dailyTotals(entries: MealEntry[]): Nutrients {
  const total = (key: keyof Nutrients) => entries.some((entry) => entry[key] === null)
    ? null
    : entries.reduce((sum, entry) => sum + (entry[key] ?? 0), 0);
  return {
    calories: total('calories')!,
    protein: total('protein'),
    carbs: total('carbs'),
    fat: total('fat'),
    fiber: total('fiber'),
  };
}
