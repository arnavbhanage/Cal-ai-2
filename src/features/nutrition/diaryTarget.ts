import { localDay } from '../../core/localDay';
import type { Meal } from '../../db/diary';

export function diaryTarget(requestedDate?: string, requestedMeal?: string) {
  const parsed = requestedDate ? new Date(`${requestedDate}T12:00:00`) : null;
  const date = parsed && Number.isFinite(parsed.getTime()) && localDay(parsed).date === requestedDate
    ? requestedDate : localDay(new Date()).date;
  const meal: Meal = requestedMeal === 'breakfast' || requestedMeal === 'lunch' || requestedMeal === 'dinner'
    ? requestedMeal : 'snacks';
  return { date, meal };
}
