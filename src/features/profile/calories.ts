export type FormulaSex = 'male' | 'female' | 'unspecified';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'very' | 'extra';
export type Objective = 'lose' | 'maintain' | 'gain';

export const activityFactors: Record<ActivityLevel, number> = {
  sedentary: 1.2, light: 1.375, moderate: 1.55, very: 1.725, extra: 1.9,
};
export const calorieFloor = (sex: FormulaSex) => sex === 'male' ? 1500 : 1200;

export type CalorieInputs = { age: number; weightKg: number; heightCm: number; formulaSex: FormulaSex; activityLevel: ActivityLevel; objective: Objective; weeklyChangeKg: number };

export function estimateCalories(input: CalorieInputs) {
  if (!Number.isInteger(input.age) || input.age < 13 || input.age > 120 || !Number.isFinite(input.weightKg) || input.weightKg < 20 || input.weightKg > 400 || !Number.isFinite(input.heightCm) || input.heightCm < 100 || input.heightCm > 250) throw new Error('Check age, weight and height');
  if (!Number.isFinite(input.weeklyChangeKg) || input.weeklyChangeKg < 0 || input.weeklyChangeKg > 1) throw new Error('Weekly change must be between 0 and 1 kg');
  if (input.objective !== 'maintain' && input.weeklyChangeKg === 0) throw new Error('Choose a weekly change target');
  if (input.age < 18 || input.formulaSex === 'unspecified') return { eligible: false as const, reason: input.age < 18 ? 'Adult calorie formulas are not suitable for someone under 18.' : 'Choose a formula setting or enter a target yourself.' };
  const bmr = 10 * input.weightKg + 6.25 * input.heightCm - 5 * input.age + (input.formulaSex === 'male' ? 5 : -161);
  const tdee = bmr * activityFactors[input.activityLevel];
  const requestedAdjustment = input.objective === 'maintain' ? 0 : input.weeklyChangeKg * 7700 / 7 * (input.objective === 'lose' ? -1 : 1);
  const adjustment = input.objective === 'lose' ? Math.max(-1000, requestedAdjustment) : requestedAdjustment;
  const rawTarget = tdee + adjustment;
  const floor = calorieFloor(input.formulaSex);
  const cappedAdjustment = adjustment !== requestedAdjustment;
  const target = Math.round(Math.max(floor, rawTarget));
  return { eligible: true as const, bmr: Math.round(bmr), tdee: Math.round(tdee), adjustment: Math.round(adjustment), target, limited: rawTarget < floor || cappedAdjustment, floor };
}
