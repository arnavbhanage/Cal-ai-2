import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter, Link } from 'expo-router';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ChoiceChip } from '../ui/ChoiceChip';
import { ActionButton, FormField } from '../ui/FormField';
import type { AppTheme } from '../ui/theme';
import { useTheme, useThemedStyles } from '../ui/ThemeProvider';
import { useProfile } from '../features/profile/ProfileContext';
import { saveBackup, saveCsvExports } from '../features/backup/saveBackup';
import { RestoreBackupButton } from '../features/backup/RestoreBackupButton';
import { getCurrentWeight, resetProfile, updateProfile } from '../db/profile';
import { getGoal, setGoal } from '../db/goals';
import { localDay } from '../core/localDay';
import type { ActivityLevel, FormulaSex, Objective } from '../features/profile/calories';
import appConfig from '../../app.json';

export default function SettingsScreen() {
  const router = useRouter();
  const { styles } = useThemedStyles(makeStyles);
  const { mode, setMode } = useTheme();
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
  const [proteinGoal, setProteinGoal] = useState('');
  const [carbGoal, setCarbGoal] = useState('');
  const [fatGoal, setFatGoal] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState<'json' | 'csv' | null>(null);
  const [backupMessage, setBackupMessage] = useState('');
  useFocusEffect(useCallback(() => { void getCurrentWeight().then(value => { if (value !== null) setWeight(String(value)); }); }, []));
  useFocusEffect(useCallback(() => {
    const date = localDay(new Date()).date;
    void Promise.all([getGoal('protein', date), getGoal('carbs', date), getGoal('fat', date)]).then(([protein, carbs, fat]) => {
      setProteinGoal(protein?.amount.toString() ?? ''); setCarbGoal(carbs?.amount.toString() ?? ''); setFatGoal(fat?.amount.toString() ?? '');
    }).catch(cause => setMessage(cause instanceof Error ? cause.message : 'Could not load macro goals'));
  }, []));

  async function save() {
    if (busy) return;
    const macros = [proteinGoal, carbGoal, fatGoal];
    if (macros.some(value => value.trim() && (!Number.isSafeInteger(Number(value)) || Number(value) < 1 || Number(value) > 1000))) {
      setMessage('Macro targets must be whole numbers from 1 to 1,000 g'); return;
    }
    setBusy(true); setMessage('');
    try {
      await updateProfile({
        name, age: Number(age), weightKg: Number(weight), heightCm: Number(height), formulaSex,
        activityLevel: activity, objective, weeklyChangeKg: objective === 'maintain' ? 0 : Number(weeklyChange),
        targetWeightKg: targetWeight.trim() ? Number(targetWeight) : null,
        calorieTarget: Number(calorieTarget), stepGoal: Number(stepGoal),
      }, Number(startingWeight));
      const date = localDay(new Date()).date;
      for (const [kind, value] of [['protein', proteinGoal], ['carbs', carbGoal], ['fat', fatGoal]] as const) {
        if (value.trim()) await setGoal(kind, Number(value), date);
      }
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

  async function exportData(format: 'json' | 'csv') {
    if (exporting) return;
    setExporting(format);
    setBackupMessage('');
    try {
      if (format === 'json') {
        if (await saveBackup()) setBackupMessage('Backup saved');
      } else {
        const count = await saveCsvExports();
        if (count) setBackupMessage(`${count} CSV files saved`);
      }
    } catch (cause) {
      setBackupMessage(cause instanceof Error ? cause.message : 'Could not save backup');
    } finally {
      setExporting(null);
    }
  }

  return <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <Text accessibilityRole="header" style={styles.title}>Your profile</Text>
    <Text style={styles.muted}>Changes to calorie and step goals begin today; earlier dated goals remain in history.</Text>
    <Text style={styles.heading}>Appearance</Text>
    <View style={styles.choices}>{(['dark', 'light'] as const).map(value => <ChoiceChip key={value} label={value === 'dark' ? 'Dark' : 'Light'} selected={mode === value} onPress={() => { void setMode(value).catch(cause => setMessage(cause instanceof Error ? cause.message : 'Could not save theme')); }} />)}</View>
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
    <Text style={styles.heading}>Daily macro targets</Text>
    <Text style={styles.muted}>Optional. Leave blank to keep an existing target unchanged.</Text>
    <FormField label="Protein target" value={proteinGoal} onChangeText={setProteinGoal} keyboardType="numeric" suffix="g" />
    <FormField label="Carb target" value={carbGoal} onChangeText={setCarbGoal} keyboardType="numeric" suffix="g" />
    <FormField label="Fat target" value={fatGoal} onChangeText={setFatGoal} keyboardType="numeric" suffix="g" />
    <ActionButton label="Save profile" onPress={() => { void save(); }} busy={busy} />
    <View style={styles.section}><Text style={styles.heading}>Connections & training</Text><Link href="/activity" style={styles.link}>Health Connect permissions and steps</Link><Link href="/scan" style={styles.link}>Gemini key and food scanner</Link><Link href="/(tabs)/workout" style={styles.link}>Workout log</Link></View>
    <View style={styles.section}><Text style={styles.heading}>Privacy</Text><Text style={styles.muted}>Your profile, meals, workouts, weight, and cached steps are stored on this device. Food photos are sent to Gemini only when you choose Analyze. Barcode lookup contacts Open Food Facts. You can revoke step access in Health Connect settings.</Text></View>
    <View style={styles.section}>
      <Text style={styles.heading}>Data backup</Text>
      <Text style={styles.muted}>Save a JSON copy of your fitness data to a folder you choose. The file contains personal information.</Text>
      <ActionButton label="Export JSON backup" variant="secondary" onPress={() => { void exportData('json'); }} busy={exporting === 'json'} disabled={exporting === 'csv'} />
      <ActionButton label="Export CSV files" variant="secondary" onPress={() => { void exportData('csv'); }} busy={exporting === 'csv'} disabled={exporting === 'json'} />
      {!!backupMessage && <Text accessibilityRole="alert" style={styles.message}>{backupMessage}</Text>}
      <RestoreBackupButton disabled={busy || exporting !== null} onRestored={() => router.dismissTo('/')} />
    </View>
    <Text style={styles.muted}>Fitness Tracker · version {appConfig.expo.version}</Text>
    <ActionButton label="Restart onboarding" variant="secondary" onPress={confirmReset} />
    {!!message && <Text accessibilityRole="alert" style={styles.message}>{message}</Text>}
  </ScrollView>;
}

const makeStyles = (theme: AppTheme) => StyleSheet.create({
  content: { padding: theme.spacing.lg, paddingBottom: theme.spacing.xxl, gap: theme.spacing.md },
  title: { color: theme.colors.text, fontSize: theme.typography.size.title, fontWeight: '700' },
  heading: { color: theme.colors.text, fontSize: theme.typography.size.section, fontWeight: '700' },
  muted: { color: theme.colors.muted, fontSize: theme.typography.size.body, lineHeight: theme.typography.lineHeight.body },
  section: { gap: theme.spacing.sm, paddingVertical: theme.spacing.md },
  choices: { flexDirection: 'row', gap: theme.spacing.sm },
  link: { color: theme.colors.accent, fontSize: theme.typography.size.body, paddingVertical: theme.spacing.sm },
  message: { color: theme.colors.text, fontSize: theme.typography.size.body },
});
