import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ChevronRight, Settings2 } from 'lucide-react-native';
import { localDay } from '../../core/localDay';
import { recordWeight } from '../../db/activity';
import { loadDashboard, setDailyStepGoal } from '../../db/dashboard';
import { weightSummary, weeklyWorkoutSummary } from '../../features/dashboard/summary';
import { useProfile } from '../../features/profile/ProfileContext';
import { ActionButton } from '../../ui/FormField';
import { EntrySheet } from '../../ui/EntrySheet';
import { MetricCard } from '../../ui/MetricCard';
import { WeightChart } from '../../ui/WeightChart';
import type { AppTheme } from '../../ui/theme';
import { useThemedStyles } from '../../ui/ThemeProvider';

type Snapshot = Awaited<ReturnType<typeof loadDashboard>>;
const number = (value: number) => Math.round(value).toLocaleString();
const signedWeight = (value: number | null) => value === null ? 'No comparison yet' : `${value > 0 ? '+' : ''}${value.toFixed(1)} kg`;

export default function DashboardScreen() {
  const { theme, styles } = useThemedStyles(makeStyles);
  const router = useRouter();
  const { profile, refresh: refreshProfile } = useProfile();
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [date, setDate] = useState('');
  const [weekStart, setWeekStart] = useState('');
  const [error, setError] = useState('');
  const [weightSheet, setWeightSheet] = useState(false);
  const [stepsSheet, setStepsSheet] = useState(false);
  const [weightInput, setWeightInput] = useState('');
  const [stepsInput, setStepsInput] = useState('');
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const now = new Date();
      const today = localDay(now).date;
      const monday = new Date(now); monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
      const start = localDay(monday).date;
      setDate(today); setWeekStart(start);
      setSnapshot(await loadDashboard(today, start));
      setError('');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not load dashboard'); }
  }, []);
  useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));

  async function saveWeight() {
    if (busy) return;
    const value = Number(weightInput);
    if (!weightInput.trim() || !Number.isFinite(value) || value < 20 || value > 400) { setError('Enter a valid weight between 20 and 400 kg'); return; }
    setBusy(true);
    try { await recordWeight(date, value); await refresh(); setWeightSheet(false); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not save weight'); }
    finally { setBusy(false); }
  }
  async function saveStepsGoal() {
    if (busy) return;
    const value = Number(stepsInput);
    if (!stepsInput.trim() || !Number.isSafeInteger(value)) { setError('Enter a whole-number step goal'); return; }
    setBusy(true);
    try { await setDailyStepGoal(value); await refreshProfile(); await refresh(); setStepsSheet(false); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not save step goal'); }
    finally { setBusy(false); }
  }

  const nutrition = snapshot?.nutrition;
  const goal = snapshot?.calorieGoal ?? profile?.calorie_target ?? null;
  const stepGoal = snapshot?.stepGoal ?? profile?.step_goal ?? null;
  const weight = snapshot && profile ? weightSummary(snapshot.weights, date, profile.starting_weight_kg) : null;
  const workouts = snapshot && date && weekStart ? weeklyWorkoutSummary(snapshot.workoutDays, date, weekStart, snapshot.completedWorkouts) : null;
  const remainingCalories = goal !== null && nutrition?.calories !== null && nutrition?.calories !== undefined ? goal - nutrition.calories : null;
  const remainingSteps = stepGoal !== null && snapshot?.steps ? Math.max(0, stepGoal - snapshot.steps.steps) : null;

  return <ScrollView contentContainerStyle={styles.content}>
    <View style={styles.header}>
      <View><Text style={styles.eyebrow}>TODAY · {date || '—'}</Text><Text accessibilityRole="header" style={styles.title}>Hello, {profile?.name ?? 'there'}</Text></View>
      <Pressable accessibilityRole="button" accessibilityLabel="Settings" onPress={() => router.push('/settings')} style={styles.settings}><Settings2 size={22} color={theme.colors.text} /></Pressable>
    </View>
    <Text style={styles.subtitle}>Your day, at a glance.</Text>
    {!!error && <Text accessibilityRole="alert" style={styles.error}>{error} <Text onPress={() => { void refresh(); }}>Retry</Text></Text>}
    {!snapshot && !error && <Text style={styles.muted}>Loading your day…</Text>}

    {snapshot && profile && <>
      <View style={styles.grid}>
        <View style={styles.gridItem}><MetricCard label="Calories" value={nutrition?.meal_count ? `${number(nutrition.calories ?? 0)} kcal` : 'No food logged'} detail={remainingCalories === null ? goal === null ? 'No target set' : `Target ${number(goal)} kcal` : remainingCalories >= 0 ? `${number(remainingCalories)} remaining · target ${number(goal!)}` : `${number(-remainingCalories)} above target`} current={nutrition?.calories ?? undefined} goal={goal ?? undefined} onPress={() => router.push('/(tabs)/food')} /></View>
        <View style={styles.gridItem}><MetricCard label="Steps" value={snapshot.steps ? number(snapshot.steps.steps) : 'No step data'} detail={remainingSteps === null ? stepGoal === null ? 'No target set' : `Target ${number(stepGoal)} steps` : `${number(remainingSteps)} remaining · ${Math.round(snapshot.steps!.steps / stepGoal! * 100)}% of goal`} current={snapshot.steps?.steps} goal={stepGoal ?? undefined} onPress={() => router.push('/activity')} /></View>
      </View>
      <View style={styles.section}>
        <View style={styles.sectionHeader}><Text style={styles.heading}>Weight trend</Text><ChevronRight size={18} color={theme.colors.muted} /></View>
        <View style={styles.panel}>
          <Pressable accessibilityRole="button" accessibilityLabel="Open weight details" onPress={() => router.push('/progress')} style={styles.weightHeader}><Text style={styles.hero}>{weight?.current === null ? 'No weight' : `${weight?.current.toFixed(1)} kg`}</Text><Text style={styles.muted}>{signedWeight(weight?.change ?? null)} overall</Text></Pressable>
          <WeightChart points={snapshot.weights.slice(-30)} startingWeight={profile.starting_weight_kg} targetWeight={profile.target_weight_kg} />
          <Text style={styles.muted}>7-day average: {weight?.weekAverage === null ? 'Not enough entries' : `${weight?.weekAverage.toFixed(1)} kg`} · Previous week: {signedWeight(weight?.weeklyChange ?? null)}</Text>
        </View>
      </View>
      <View style={styles.grid}>
        <View style={styles.gridItem}><MetricCard label="Protein" value={nutrition?.protein === null ? 'Unknown' : `${number(nutrition?.protein ?? 0)} g`} detail={nutrition?.unknown_protein ? `${nutrition.unknown_protein} entries missing protein` : snapshot.proteinGoal === null ? 'No target set' : `Target ${number(snapshot.proteinGoal)} g`} current={nutrition?.protein ?? undefined} goal={snapshot.proteinGoal ?? undefined} onPress={() => router.push('/(tabs)/food')} /></View>
        <View style={styles.gridItem}><MetricCard label="Workout" value={workouts?.today?.template_name ?? (workouts?.today?.status === 'rest' ? 'Rest day' : 'No plan today')} detail={workouts?.today?.completed ? 'Completed' : workouts?.today?.status === 'skipped' ? 'Skipped' : workouts?.today?.status === 'rescheduled' ? 'Rescheduled' : 'Tap for your plan'} onPress={() => router.push('/(tabs)/workout')} /></View>
      </View>
      <View style={styles.section}>
        <Text style={styles.heading}>This week</Text>
        <MetricCard label="Workout consistency" value={`${workouts?.completed ?? 0} completed`} detail={`${workouts?.missed ?? 0} missed · ${workouts?.skipped ?? 0} skipped · ${workouts?.adherence === null ? 'No past scheduled days' : `${Math.round(workouts!.adherence * 100)}% adherence`} · ${workouts?.streak ?? 0} streak`} onPress={() => router.push('/workout-insights')} />
        <ActionButton label="View weekly report" variant="secondary" onPress={() => router.push('/weekly-report')} />
      </View>
      <Text style={styles.muted}>Estimated maintenance: {profile.maintenance_calories === null ? 'Not available' : `${number(profile.maintenance_calories)} kcal/day`}</Text>
      <View style={styles.section}><Text style={styles.heading}>Quick actions</Text>
        <View style={styles.grid}>
          <View style={styles.gridItem}><ActionButton label="Add food" onPress={() => router.push('/(tabs)/food?entry=manual')} /></View>
          <View style={styles.gridItem}><ActionButton label="Scan food" variant="secondary" onPress={() => router.push('/scan')} /></View>
          <View style={styles.gridItem}><ActionButton label="Log weight" variant="secondary" onPress={() => { setError(''); setWeightInput(weight?.current?.toString() ?? ''); setWeightSheet(true); }} /></View>
          <View style={styles.gridItem}><ActionButton label="Start workout" variant="secondary" onPress={() => router.push('/(tabs)/workout')} /></View>
        </View>
        <ActionButton label="Edit step goal" variant="ghost" onPress={() => { setError(''); setStepsInput(stepGoal?.toString() ?? ''); setStepsSheet(true); }} />
      </View>
    </>}
    <EntrySheet visible={weightSheet} title="Log body weight" label="Weight" value={weightInput} onChangeText={setWeightInput} onClose={() => setWeightSheet(false)} onSave={() => { void saveWeight(); }} keyboardType="decimal-pad" suffix="kg" error={error || undefined} busy={busy} />
    <EntrySheet visible={stepsSheet} title="Daily step goal" label="Your target" value={stepsInput} onChangeText={setStepsInput} onClose={() => setStepsSheet(false)} onSave={() => { void saveStepsGoal(); }} keyboardType="numeric" suffix="steps" error={error || undefined} busy={busy} />
  </ScrollView>;
}

const makeStyles = (theme: AppTheme) => StyleSheet.create({
  content: { padding: theme.spacing.lg, paddingTop: theme.spacing.xl, paddingBottom: 130, gap: theme.spacing.lg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  eyebrow: { color: theme.colors.accent, fontSize: theme.typography.size.caption, fontWeight: '700', letterSpacing: 1.5 },
  title: { color: theme.colors.text, fontSize: theme.typography.size.title, lineHeight: theme.typography.lineHeight.title, fontWeight: '700' },
  settings: { width: theme.size.touch, height: theme.size.touch, alignItems: 'center', justifyContent: 'center', borderRadius: theme.radius.pill, backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1 },
  subtitle: { color: theme.colors.muted, fontSize: theme.typography.size.body },
  section: { gap: theme.spacing.md },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heading: { color: theme.colors.text, fontSize: theme.typography.size.section, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  gridItem: { width: '48%', flexGrow: 1 },
  panel: { padding: theme.spacing.lg, backgroundColor: theme.colors.surface, borderRadius: theme.radius.lg, borderColor: theme.colors.border, borderWidth: 1, gap: theme.spacing.md },
  weightHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  hero: { color: theme.colors.text, fontSize: theme.typography.size.title, fontWeight: '700' },
  muted: { color: theme.colors.muted, fontSize: theme.typography.size.label, lineHeight: theme.typography.lineHeight.label },
  error: { color: theme.colors.danger, fontSize: theme.typography.size.body },
});
