import { personalRecords, workoutAdherence, type DayRecord, type StrengthSet } from '../workout/analytics.ts';
import type { StepObservation } from './stepTrends.ts';
import type { NutritionDay } from '../../db/weeklyReport';
import type { WeightPoint } from '../../db/dashboard';

export function weeklySummary(input: { nutrition: NutritionDay[]; steps: StepObservation[]; workouts: DayRecord[]; weights: WeightPoint[]; sets: StrengthSet[]; completed: number }, start: string, end: string, today: string) {
  const { nutrition, steps, workouts, weights, sets } = input;
  const calories = nutrition.length ? nutrition.reduce((sum, day) => sum + day.calories, 0) / nutrition.length : null;
  const knownProtein = nutrition.reduce((sum, day) => sum + day.protein_known, 0);
  const meals = nutrition.reduce((sum, day) => sum + day.meals, 0);
  const proteinDays = nutrition.filter(day => day.protein_known > 0);
  const protein = proteinDays.length ? proteinDays.reduce((sum, day) => sum + (day.protein ?? 0), 0) / proteinDays.length : null;
  const averageSteps = steps.length ? steps.reduce((sum, day) => sum + day.steps, 0) / steps.length : null;
  const eligibleSteps = steps.filter(day => day.goal !== null && day.goal > 0);
  const achievedSteps = eligibleSteps.filter(day => day.steps >= day.goal!).length;
  const adherence = workoutAdherence(workouts, today);
  const prior = [...weights].filter(point => point.local_date < start).at(-1);
  const latest = [...weights].filter(point => point.local_date >= start && point.local_date <= end).at(-1);
  const weightChange = prior && latest ? latest.kilograms - prior.kilograms : null;
  const exerciseIds = new Set(sets.map(set => set.exercise_id));
  const records = [...exerciseIds].flatMap(id => personalRecords(sets, id).filter(record => record.date >= start && record.date <= end));
  return { calories, loggedDays: nutrition.length, protein, proteinKnown: knownProtein, meals, averageSteps, achievedSteps, eligibleSteps: eligibleSteps.length, workoutsCompleted: input.completed, adherence, weightChange, latestWeight: latest?.kilograms ?? null, records };
}
