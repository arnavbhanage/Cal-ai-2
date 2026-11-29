import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChoiceChip } from '../ui/ChoiceChip';
import { ActionButton, FormField } from '../ui/FormField';
import type { AppTheme } from '../ui/theme';
import { useThemedStyles } from '../ui/ThemeProvider';
import { estimateCalories, type ActivityLevel, type FormulaSex, type Objective } from '../features/profile/calories';
import { useProfile } from '../features/profile/ProfileContext';
import { saveOnboarding } from '../db/profile';
import { requestStepAccess } from '../features/activity/healthConnect';
import { RestoreBackupButton } from '../features/backup/RestoreBackupButton';

const steps = ['Welcome', 'Your body', 'Activity', 'Objective', 'Calories', 'Step goal', 'Health Connect', 'Review'];
const activities: { value: ActivityLevel; label: string; hint: string }[] = [
  { value: 'sedentary', label: 'Mostly seated', hint: 'Little planned exercise' },
  { value: 'light', label: 'Lightly active', hint: 'Some movement or light exercise' },
  { value: 'moderate', label: 'Moderately active', hint: 'Regular exercise through the week' },
  { value: 'very', label: 'Very active', hint: 'Hard exercise most days' },
  { value: 'extra', label: 'Highly active', hint: 'Intense training and active work' },
];

export default function OnboardingScreen() {
  const { styles } = useThemedStyles(makeStyles);
  const { refresh } = useProfile();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [formulaSex, setFormulaSex] = useState<FormulaSex>('unspecified');
  const [activity, setActivity] = useState<ActivityLevel>('sedentary');
  const [objective, setObjective] = useState<Objective>('maintain');
  const [weeklyChange, setWeeklyChange] = useState('0.25');
  const [targetWeight, setTargetWeight] = useState('');
  const [calorieTarget, setCalorieTarget] = useState('');
  const [stepGoal, setStepGoal] = useState('');
  const [healthResult, setHealthResult] = useState('You can connect later in Activity.');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  let estimate: ReturnType<typeof estimateCalories> | null = null;
  try {
    if (age && weight && height) estimate = estimateCalories({ age: Number(age), weightKg: Number(weight), heightCm: Number(height), formulaSex, activityLevel: activity, objective, weeklyChangeKg: objective === 'maintain' ? 0 : Number(weeklyChange) });
  } catch { /* The current step shows validation before continuing. */ }

  function next() {
    try {
      setError('');
      if (step === 0 && (!name.trim() || !Number.isInteger(Number(age)) || Number(age) < 13 || Number(age) > 120)) throw new Error('Enter your name and an age from 13 to 120');
      if (step === 1 && (!Number.isFinite(Number(weight)) || Number(weight) < 20 || Number(weight) > 400 || !Number.isFinite(Number(height)) || Number(height) < 100 || Number(height) > 250)) throw new Error('Check weight and height');
      if (step === 3 && objective !== 'maintain' && (!Number.isFinite(Number(weeklyChange)) || Number(weeklyChange) <= 0 || Number(weeklyChange) > 1)) throw new Error('Choose a weekly change up to 1 kg');
      if (step === 4 && (!Number.isInteger(Number(calorieTarget)) || Number(calorieTarget) < (Number(age) >= 18 ? formulaSex === 'male' ? 1500 : 1200 : 1))) throw new Error('Enter a suitable daily calorie target');
      if (step === 5 && (!Number.isSafeInteger(Number(stepGoal)) || Number(stepGoal) < 1 || Number(stepGoal) > 100000)) throw new Error('Enter a step goal between 1 and 100,000');
      if (step === 3 && estimate?.eligible && !calorieTarget) setCalorieTarget(String(estimate.target));
      setStep(current => Math.min(current + 1, steps.length - 1));
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Check your answers'); }
  }
  async function finish() {
    if (busy) return;
    setBusy(true); setError('');
    try {
      await saveOnboarding({
        name, age: Number(age), weightKg: Number(weight), heightCm: Number(height),
        formulaSex, activityLevel: activity, objective, weeklyChangeKg: objective === 'maintain' ? 0 : Number(weeklyChange),
        targetWeightKg: targetWeight.trim() ? Number(targetWeight) : null,
        calorieTarget: Number(calorieTarget), stepGoal: Number(stepGoal),
      });
      await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not save profile'); }
    finally { setBusy(false); }
  }
  async function connect() {
    setBusy(true); setError('');
    try { setHealthResult(await requestStepAccess() ? 'Steps access granted.' : 'Steps access was not granted. You can connect later.'); }
    catch (cause) { setHealthResult(cause instanceof Error ? cause.message : 'Health Connect unavailable. You can connect later.'); }
    finally { setBusy(false); }
  }
  return <SafeAreaView edges={['top', 'bottom']} style={styles.screen}><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <View style={styles.top}><Text style={styles.brand}>FITNESS TRACKER</Text><Text style={styles.counter}>{step + 1} / {steps.length}</Text></View>
    <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: steps.length, now: step + 1 }} style={styles.track}><View style={[styles.fill, { width: `${(step + 1) / steps.length * 100}%` }]} /></View>
    <Text accessibilityRole="header" style={styles.title}>{steps[step]}</Text>
    {step === 0 && <>
      <Text style={styles.body}>A few details will make your goals and daily view yours.</Text>
      <FormField label="Your name" value={name} onChangeText={setName} placeholder="What should we call you?" />
      <FormField label="Age" value={age} onChangeText={setAge} keyboardType="numeric" suffix="years" />
    </>}
    {step === 1 && <>
      <Text style={styles.body}>These measurements help estimate energy needs. You can change them later.</Text>
      <FormField label="Current weight" value={weight} onChangeText={setWeight} keyboardType="decimal-pad" suffix="kg" />
      <FormField label="Height" value={height} onChangeText={setHeight} keyboardType="decimal-pad" suffix="cm" />
      <Text style={styles.label}>Formula setting</Text>
      <ChoiceChip label="Male equation" selected={formulaSex === 'male'} onPress={() => setFormulaSex('male')} />
      <ChoiceChip label="Female equation" selected={formulaSex === 'female'} onPress={() => setFormulaSex('female')} />
      <ChoiceChip label="Use my own calorie target" selected={formulaSex === 'unspecified'} onPress={() => setFormulaSex('unspecified')} hint="No automatic formula estimate will be shown" />
    </>}
    {step === 2 && <>
      <Text style={styles.body}>Choose a typical week, including movement outside planned workouts.</Text>
      {activities.map(item => <ChoiceChip key={item.value} label={item.label} hint={item.hint} selected={activity === item.value} onPress={() => setActivity(item.value)} />)}
    </>}
    {step === 3 && <>
      <Text style={styles.body}>Your objective guides an estimate. Daily intake and weight changes will vary.</Text>
      {([['lose', 'Lose weight'], ['maintain', 'Maintain weight'], ['gain', 'Gain weight']] as [Objective, string][]).map(([value, label]) => <ChoiceChip key={value} label={label} selected={objective === value} onPress={() => setObjective(value)} />)}
      {objective !== 'maintain' && <FormField label={objective === 'lose' ? 'Desired loss per week' : 'Desired gain per week'} value={weeklyChange} onChangeText={setWeeklyChange} keyboardType="decimal-pad" suffix="kg" hint="This is an estimate, not a guaranteed rate." />}
      <FormField label="Long-term target weight (optional)" value={targetWeight} onChangeText={setTargetWeight} keyboardType="decimal-pad" suffix="kg" />
    </>}
    {step === 4 && <>
      <Text style={styles.body}>A starting estimate you can adjust. It is not a medical prescription.</Text>
      {estimate?.eligible ? <>
        <View style={styles.summary}><Text style={styles.value}>BMR  {estimate.bmr} kcal</Text><Text style={styles.body}>At rest, using the Mifflin–St Jeor adult formula.</Text></View>
        <View style={styles.summary}><Text style={styles.value}>Maintenance  {estimate.tdee} kcal</Text><Text style={styles.body}>BMR × your activity factor.</Text></View>
        <View style={styles.summary}><Text style={styles.value}>Goal adjustment  {estimate.adjustment > 0 ? '+' : ''}{estimate.adjustment} kcal/day</Text><Text style={styles.body}>Based on your weekly objective.</Text></View>
        <Text style={styles.value}>Suggested target  {estimate.target} kcal/day</Text>
        {estimate.limited && <Text style={styles.warning}>The suggested target was limited to avoid an excessively low intake or deficit.</Text>}
      </> : <Text style={styles.warning}>{estimate?.reason ?? 'Complete your body details to see an estimate.'} Enter a target that is appropriate for you.</Text>}
      <Text style={styles.body}>If pregnant, breastfeeding, or managing a medical condition, ask a qualified clinician before using an energy target.</Text>
      <FormField label="Your daily calorie target" value={calorieTarget} onChangeText={setCalorieTarget} keyboardType="numeric" suffix="kcal" />
    </>}
    {step === 5 && <>
      <Text style={styles.body}>Pick a daily step goal that fits your current routine. You can revise it any time.</Text>
      <View style={styles.row}>{[5000, 7500, 10000].map(value => <View key={value} style={styles.choice}><ChoiceChip label={value.toLocaleString()} selected={stepGoal === String(value)} onPress={() => setStepGoal(String(value))} /></View>)}</View>
      <FormField label="Custom step goal" value={stepGoal} onChangeText={setStepGoal} keyboardType="numeric" suffix="steps" />
    </>}
    {step === 6 && <>
      <Text style={styles.body}>Health Connect can share steps and recorded distance stored on your phone, including data synced by Google Fit. You can allow steps and choose whether to share distance. You can skip now and connect from Activity later.</Text>
      <ActionButton label="Connect Health Connect" onPress={() => { void connect(); }} busy={busy} />
      <Text style={styles.body}>{healthResult}</Text>
    </>}
    {step === 7 && <>
      <Text style={styles.body}>Review your plan. Tap Edit beside any section before finishing.</Text>
      <View style={styles.summary}><Text style={styles.value}>{name}, {age} years</Text><Text style={styles.body}>{weight} kg · {height} cm</Text><ActionButton label="Edit personal details" variant="ghost" onPress={() => setStep(0)} /></View>
      <View style={styles.summary}><Text style={styles.value}>{objective === 'maintain' ? 'Maintain weight' : `${objective === 'lose' ? 'Lose' : 'Gain'} ${weeklyChange} kg/week`}</Text><Text style={styles.body}>Maintenance estimate: {estimate?.eligible ? `${estimate.tdee} kcal/day` : 'Not available'}</Text><ActionButton label="Edit objective" variant="ghost" onPress={() => setStep(3)} /></View>
      <View style={styles.summary}><Text style={styles.value}>{calorieTarget} kcal/day</Text><Text style={styles.body}>Your chosen calorie target</Text><ActionButton label="Edit calories" variant="ghost" onPress={() => setStep(4)} /></View>
      <View style={styles.summary}><Text style={styles.value}>{Number(stepGoal).toLocaleString()} steps/day</Text><ActionButton label="Edit steps" variant="ghost" onPress={() => setStep(5)} /></View>
    </>}
    {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
    <View style={styles.navigation}>
      {step > 0 && <View style={styles.half}><ActionButton label="Back" variant="secondary" onPress={() => { setError(''); setStep(value => value - 1); }} /></View>}
      <View style={styles.half}><ActionButton label={step === steps.length - 1 ? 'Finish setup' : step === 6 ? 'Continue or skip' : 'Continue'} onPress={step === steps.length - 1 ? () => { void finish(); } : next} busy={busy} /></View>
    </View>
    {step === 0 && <RestoreBackupButton />}
  </ScrollView></SafeAreaView>;
}

const makeStyles = (theme: AppTheme) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  content: { flexGrow: 1, paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.lg, paddingBottom: theme.spacing.lg, gap: theme.spacing.md },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { color: theme.colors.accent, fontSize: theme.typography.size.caption, fontWeight: '700', letterSpacing: 2 },
  counter: { color: theme.colors.muted, fontSize: theme.typography.size.label },
  track: { height: 4, borderRadius: theme.radius.pill, backgroundColor: theme.colors.elevated, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: theme.colors.accent },
  title: { color: theme.colors.text, fontSize: theme.typography.size.hero, lineHeight: theme.typography.lineHeight.hero, fontWeight: '700', marginTop: theme.spacing.lg },
  body: { color: theme.colors.muted, fontSize: theme.typography.size.body, lineHeight: theme.typography.lineHeight.body },
  label: { color: theme.colors.text, fontSize: theme.typography.size.label, fontWeight: '600' },
  value: { color: theme.colors.text, fontSize: theme.typography.size.value, lineHeight: theme.typography.lineHeight.value, fontWeight: '700' },
  warning: { color: theme.colors.warning, fontSize: theme.typography.size.body, lineHeight: theme.typography.lineHeight.body },
  error: { color: theme.colors.danger, fontSize: theme.typography.size.body },
  row: { flexDirection: 'row', gap: theme.spacing.sm },
  choice: { flex: 1 },
  summary: { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: theme.border.hairline, borderRadius: theme.radius.md, padding: theme.spacing.md, gap: theme.spacing.sm },
  navigation: { flexDirection: 'row', gap: theme.spacing.sm, marginTop: 'auto', paddingTop: theme.spacing.lg },
  half: { flex: 1 },
});
