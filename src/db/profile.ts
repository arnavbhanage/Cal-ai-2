import { localDay } from '../core/localDay';
import { estimateCalories, type ActivityLevel, type FormulaSex, type Objective } from '../features/profile/calories';
import { openDatabase } from './database';

export type UserProfile = {
  id: 1;
  name: string;
  age: number;
  height_cm: number;
  formula_sex: FormulaSex;
  activity_level: ActivityLevel;
  objective: Objective;
  weekly_change_kg: number;
  starting_weight_kg: number;
  target_weight_kg: number | null;
  maintenance_calories: number | null;
  calorie_target: number;
  step_goal: number;
  completed_at: string;
};
export type ProfileInput = {
  name: string; age: number; weightKg: number; heightCm: number; formulaSex: FormulaSex;
  activityLevel: ActivityLevel; objective: Objective; weeklyChangeKg: number;
  targetWeightKg: number | null; calorieTarget: number; stepGoal: number;
};

export async function getProfile() {
  const db = await openDatabase();
  return db.getFirstAsync<UserProfile>('SELECT * FROM user_profile WHERE id=1');
}
export async function getCurrentWeight() {
  const db = await openDatabase();
  const row = await db.getFirstAsync<{ kilograms: number }>('SELECT kilograms FROM weight_entries ORDER BY local_date DESC LIMIT 1');
  return row?.kilograms ?? null;
}

export async function saveOnboarding(input: ProfileInput) {
  const name = input.name.trim();
  if (!name || name.length > 80) throw new Error('Enter a name of up to 80 characters');
  const estimate = estimateCalories({ age: input.age, weightKg: input.weightKg, heightCm: input.heightCm, formulaSex: input.formulaSex, activityLevel: input.activityLevel, objective: input.objective, weeklyChangeKg: input.weeklyChangeKg });
  const minimum = input.age >= 18 ? input.formulaSex === 'male' ? 1500 : 1200 : 1;
  if (!Number.isInteger(input.calorieTarget) || input.calorieTarget < minimum || input.calorieTarget > 10000) throw new Error(`Calorie target must be between ${minimum} and 10,000 kcal`);
  if (!Number.isSafeInteger(input.stepGoal) || input.stepGoal < 1 || input.stepGoal > 100000) throw new Error('Step goal must be between 1 and 100,000');
  if (input.targetWeightKg !== null && (!Number.isFinite(input.targetWeightKg) || input.targetWeightKg < 20 || input.targetWeightKg > 400)) throw new Error('Check target weight');
  const now = new Date();
  const date = localDay(now).date;
  const db = await openDatabase();
  await db.withExclusiveTransactionAsync(async tx => {
    if (await tx.getFirstAsync('SELECT id FROM user_profile WHERE id=1')) throw new Error('Onboarding is already complete');
    await tx.runAsync(
      'INSERT INTO user_profile(id,name,age,height_cm,formula_sex,activity_level,objective,weekly_change_kg,starting_weight_kg,target_weight_kg,maintenance_calories,calorie_target,step_goal,completed_at) VALUES(1,?,?,?,?,?,?,?,?,?,?,?,?,?)',
      name, input.age, input.heightCm, input.formulaSex, input.activityLevel, input.objective, input.weeklyChangeKg, input.weightKg, input.targetWeightKg, estimate.eligible ? estimate.tdee : null, input.calorieTarget, input.stepGoal, now.toISOString(),
    );
    await tx.runAsync('INSERT INTO weight_entries(local_date,kilograms) VALUES(?,?) ON CONFLICT(local_date) DO NOTHING', date, input.weightKg);
    for (const [kind, amount] of [['calories', input.calorieTarget], ['steps', input.stepGoal], ['weight', input.targetWeightKg ?? 0]] as [string, number][]) {
      await tx.runAsync('INSERT INTO goals(kind,amount,effective_date) VALUES(?,?,?) ON CONFLICT(kind,effective_date) DO UPDATE SET amount=excluded.amount', kind, amount, date);
    }
  });
}

export async function updateProfile(input: ProfileInput, startingWeightKg: number) {
  const name = input.name.trim();
  if (!name || name.length > 80) throw new Error('Enter a name of up to 80 characters');
  if (!Number.isFinite(startingWeightKg) || startingWeightKg < 20 || startingWeightKg > 400) throw new Error('Check starting weight');
  const estimate = estimateCalories({ age: input.age, weightKg: input.weightKg, heightCm: input.heightCm, formulaSex: input.formulaSex, activityLevel: input.activityLevel, objective: input.objective, weeklyChangeKg: input.weeklyChangeKg });
  const minimum = input.age >= 18 ? input.formulaSex === 'male' ? 1500 : 1200 : 1;
  if (!Number.isInteger(input.calorieTarget) || input.calorieTarget < minimum || input.calorieTarget > 10000 || !Number.isSafeInteger(input.stepGoal) || input.stepGoal < 1 || input.stepGoal > 100000) throw new Error('Check calorie and step goals');
  if (input.targetWeightKg !== null && (!Number.isFinite(input.targetWeightKg) || input.targetWeightKg < 20 || input.targetWeightKg > 400)) throw new Error('Check target weight');
  const date = localDay(new Date()).date;
  const db = await openDatabase();
  await db.withExclusiveTransactionAsync(async tx => {
    await tx.runAsync(
      'UPDATE user_profile SET name=?,age=?,height_cm=?,formula_sex=?,activity_level=?,objective=?,weekly_change_kg=?,starting_weight_kg=?,target_weight_kg=?,maintenance_calories=?,calorie_target=?,step_goal=? WHERE id=1',
      name, input.age, input.heightCm, input.formulaSex, input.activityLevel, input.objective, input.weeklyChangeKg, startingWeightKg, input.targetWeightKg, estimate.eligible ? estimate.tdee : null, input.calorieTarget, input.stepGoal,
    );
    await tx.runAsync('INSERT INTO weight_entries(local_date,kilograms) VALUES(?,?) ON CONFLICT(local_date) DO UPDATE SET kilograms=excluded.kilograms', date, input.weightKg);
    for (const [kind, amount] of [['calories', input.calorieTarget], ['steps', input.stepGoal], ['weight', input.targetWeightKg ?? 0]] as [string, number][]) {
      await tx.runAsync('INSERT INTO goals(kind,amount,effective_date) VALUES(?,?,?) ON CONFLICT(kind,effective_date) DO UPDATE SET amount=excluded.amount', kind, amount, date);
    }
  });
}

export async function resetProfile() {
  const db = await openDatabase();
  await db.runAsync('DELETE FROM user_profile WHERE id=1');
}

