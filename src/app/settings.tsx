import { useCallback, useState } from 'react';
import { useFocusEffect, Link } from 'expo-router';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ChoiceChip } from '../ui/ChoiceChip';
import { ActionButton, FormField } from '../ui/FormField';
import { theme } from '../ui/theme';
import { useProfile } from '../features/profile/ProfileContext';
import { getCurrentWeight, resetProfile, updateProfile } from '../db/profile';
import type { ActivityLevel, FormulaSex, Objective } from '../features/profile/calories';

export default function SettingsScreen() {
  const { profile, refresh } = useProfile();
  const [name, setName] = useState(profile?.name ?? '');
  const [age, setAge] = useState(profile?.age.toString() ?? '');
  const [height, setHeight] = useState(profile?.height_cm.toString() ?? '');
  const [weight, setWeight] = useState(profile?.starting_weight_kg.toString() ?? '');
  const [startingWeight, setStartingWeight] = useState(profile?.starting_weight_kg.toString() ?? '');
  const [formulaSex, setFormulaSex] = useState<FormulaSex>(profile?.formula_sex ?? 'unspecified');
  const [activity, setActivity] = useState<ActivityLevel>(profile?.activity_level ?? 'sedentary');
  const [objective, setObjective] = useState<Objective>(profile?.objective ?? 'maintain');
  const [weeklyChange, setWeeklyChange] = useState(profile?.weekly_change_kg.toString() ?? '0');
  const [targetWeight, setTargetWeight] = useState(profile?.target_weight_kg?.toString() ?? '');
  const [calorieTarget, setCalorieTarget] = useState(profile?.calorie_target.toString() ?? '');
  const [stepGoal, setStepGoal] = useState(profile?.step_goal.toString() ?? '');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  useFocusEffect(useCallback(() => { void getCurrentWeight().then(value => { if (value !== null) setWeight(String(value)); }); }, []));

  async function save() {
    if (busy) return;
    setBusy(true); setMessage('');
    try {
      await updateProfile({
        name, age: Number(age), weightKg: Number(weight), heightCm: Number(height), formulaSex,
        activityLevel: activity, objective, weeklyChangeKg: objective === 'maintain' ? 0 : Number(weeklyChange),
        targetWeightKg: targetWeight.trim() ? Number(targetWeight) : null,
        calorieTarget: Number(calorieTarget), stepGoal: Number(stepGoal),
      }, Number(startingWeight));
      await refresh(); setMessage('Profile and goals saved');
    } catch (cause) { setMessage(cause instanceof Error ? cause.message : 'Could not save profile'); }
    finally { setBusy(false); }
  }
  function confirmReset() {
    Alert.alert('Restart onboarding?', 'Your workout and food history will remain. Your profile will be removed and onboarding will open again.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset profile', style: 'destructive', onPress: () => { void resetProfile().then(refresh).catch(cause => setMessage(cause instanceof Error ? cause.message : 'Could not reset profile')); } },
    ]);
  }
  return <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <Text accessibilityRole="header" style={styles.title}>Your profile</Text>
    <Text style={styles.muted}>Changes to calorie and step goals begin today; earlier dated goals remain in history.</Text>
    <FormField label="Name" value={name} onChangeText={setName} />
    <FormField label="Age" value={age} onChangeText={setAge} keyboardType="numeric" suffix="years" />
    <FormField label="Height" value={height} onChangeText={setHeight} keyboardType="decimal-pad" suffix="cm" />
    <FormField label="Current weight" value={weight} onChangeText={setWeight} keyboardType="decimal-pad" suffix="kg" />
    <FormField label="Starting weight" value={startingWeight} onChangeText={setStartingWeight} keyboardType="decimal-pad" suffix="kg" />
    <Text style={styles.heading}>Calorie formula</Text>
    {([['male', 'Male equation'], ['female', 'Female equation'], ['unspecified', 'Manual target only']] as [FormulaSex, string][]).map(([value, label]) => <ChoiceChip key={value} label={label} selected={formulaSex === value} onPress={() => setFormulaSex(value)} />)}
    <Text style={styles.heading}>Activity level</Text>
    {([['sedentary', 'Mostly seated'], ['light', 'Lightly active'], ['moderate', 'Moderately active'], ['very', 'Very active'], ['extra', 'Highly active']] as [ActivityLevel, string][]).map(([value, label]) => <ChoiceChip key={value} label={label} selected={activity === value} onPress={() => setActivity(value)} />)}
    <Text style={styles.heading}>Objective</Text>
    {([['lose', 'Lose weight'], ['maintain', 'Maintain weight'], ['gain', 'Gain weight']] as [Objective, string][]).map(([value, label]) => <ChoiceChip key={value} label={label} selected={objective === value} onPress={() => setObjective(value)} />)}
    {objective !== 'maintain' && <FormField label="Weekly change target" value={weeklyChange} onChangeText={setWeeklyChange} keyboardType="decimal-pad" suffix="kg" />}
    <FormField label="Target weight (optional)" value={targetWeight} onChangeText={setTargetWeight} keyboardType="decimal-pad" suffix="kg" />
    <FormField label="Daily calorie target" value={calorieTarget} onChangeText={setCalorieTarget} keyboardType="numeric" suffix="kcal" />
    <FormField label="Daily step goal" value={stepGoal} onChangeText={setStepGoal} keyboardType="numeric" suffix="steps" />
    <ActionButton label="Save profile" onPress={() => { void save(); }} busy={busy} />
    <View style={styles.section}><Text style={styles.heading}>Connections</Text><Link href="/activity" style={styles.link}>Health Connect permissions and steps</Link></View>
    <ActionButton label="Restart onboarding" variant="secondary" onPress={confirmReset} />
    {!!message && <Text accessibilityRole="alert" style={styles.message}>{message}</Text>}
  </ScrollView>;
}

const styles = StyleSheet.create({
  content: { padding: theme.spacing.lg, paddingBottom: theme.spacing.xxl, gap: theme.spacing.md },
  title: { color: theme.colors.text, fontSize: theme.typography.size.title, fontWeight: '700' },
  heading: { color: theme.colors.text, fontSize: theme.typography.size.section, fontWeight: '700' },
  muted: { color: theme.colors.muted, fontSize: theme.typography.size.body, lineHeight: theme.typography.lineHeight.body },
  section: { gap: theme.spacing.sm, paddingVertical: theme.spacing.md },
  link: { color: theme.colors.accent, fontSize: theme.typography.size.body, paddingVertical: theme.spacing.sm },
  message: { color: theme.colors.text, fontSize: theme.typography.size.body },
});
