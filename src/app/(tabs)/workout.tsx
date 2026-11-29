import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { AppState, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { localDay } from '../../core/localDay';
import { getGoal, setGoal } from '../../db/goals';
import { listWorkoutGroups, saveWorkoutGroups } from '../../db/workoutGroups';
import { groupsLeft, workoutDaysLogged, workoutGroups, workoutWeek, type GroupLog, type WorkoutGroup } from '../../features/workout/groups';
import { EntrySheet } from '../../ui/EntrySheet';
import { ActionButton } from '../../ui/FormField';
import { MetricCard } from '../../ui/MetricCard';
import { WorkoutGroupIcon } from '../../ui/WorkoutGroupIcon';
import { useThemedStyles } from '../../ui/ThemeProvider';
import type { AppTheme } from '../../ui/theme';

export default function WorkoutScreen() {
  const { theme, styles } = useThemedStyles(makeStyles);
  const [week, setWeek] = useState(() => workoutWeek(new Date()));
  const [log, setLog] = useState<GroupLog[] | null>(null);
  const [selected, setSelected] = useState<WorkoutGroup[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [goal, setWeeklyGoal] = useState<number | null>(null);
  const [goalOpen, setGoalOpen] = useState(false);
  const [goalInput, setGoalInput] = useState('');
  const [goalError, setGoalError] = useState('');
  const [savingGoal, setSavingGoal] = useState(false);

  useFocusEffect(useCallback(() => {
    let active = true;
    let request = 0;
    let displayedDate = '';
    async function refresh() {
      const next = workoutWeek(new Date());
      if (next.today === displayedDate) return;
      displayedDate = next.today;
      const currentRequest = ++request;
      setWeek(next);
      setLog(null);
      setError('');
      setSaved(false);
      try {
        const [entries, target] = await Promise.all([
          listWorkoutGroups(next.start, next.today),
          getGoal('workouts', next.today),
        ]);
        if (!active || currentRequest !== request) return;
        setLog(entries);
        setWeeklyGoal(target?.amount ?? null);
        setSelected(entries.filter(entry => entry.local_date === next.today).map(entry => entry.muscle_group));
      } catch {
        if (active && currentRequest === request) setError('Could not load your workout. Reopen the Workout tab to retry.');
      }
    }

    void refresh();
    const timer = setInterval(() => { void refresh(); }, 30_000);
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') void refresh();
    });
    return () => {
      active = false;
      clearInterval(timer);
      subscription.remove();
    };
  }, []));

  async function save() {
    if (!log || saving || week.restDay || localDay(new Date()).date !== week.today) return;
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      await saveWorkoutGroups(week.today, selected);
      const todayEntries = selected.map(muscle_group => ({ local_date: week.today, muscle_group }));
      setLog(entries => entries && [...entries.filter(entry => entry.local_date !== week.today), ...todayEntries]);
      setSaved(true);
    } catch {
      setError('Could not save your workout. Try again.');
    } finally {
      setSaving(false);
    }
  }

  async function saveWeeklyGoal() {
    if (savingGoal) return;
    const days = Number(goalInput);
    setSavingGoal(true);
    setGoalError('');
    try {
      await setGoal('workouts', days, localDay(new Date()).date);
      setWeeklyGoal(days);
      setGoalOpen(false);
    } catch (cause) {
      setGoalError(cause instanceof Error ? cause.message : 'Could not save your weekly goal');
    } finally {
      setSavingGoal(false);
    }
  }

  const remaining = log ? groupsLeft(log) : [];
  const days = log ? workoutDaysLogged(log) : 0;
  return <ScrollView contentContainerStyle={styles.content}>
    <Text accessibilityRole="header" style={styles.title}>Workout</Text>
    {log && <MetricCard
      label="Weekly workout goal"
      value={goal === null ? 'Set a goal' : `${days} of ${goal} days`}
      detail={goal === null ? `${days} logged this week` : days >= goal ? 'Goal reached · Tap to edit' : 'Tap to edit goal'}
      current={days}
      goal={goal ?? undefined}
      onPress={() => {
        setGoalInput(goal?.toString() ?? '');
        setGoalError('');
        setGoalOpen(true);
      }}
    />}
    {week.restDay ? <Text style={styles.heading}>Sunday rest day</Text> : <>
      <Text style={styles.heading}>What workout was done today?</Text>
      <View style={styles.groups}>
        {workoutGroups.map(group => {
          const checked = selected.includes(group);
          return <Pressable
            key={group}
            accessibilityRole="checkbox"
            accessibilityState={{ checked, disabled: !log || saving }}
            disabled={!log || saving}
            onPress={() => {
              setSaved(false);
              setSelected(current => checked ? current.filter(item => item !== group) : [...current, group]);
            }}
            style={[styles.group, checked && styles.checked]}
          >
            <WorkoutGroupIcon group={group} color={checked ? theme.colors.accent : theme.colors.muted} />
            <Text style={styles.label}>{group === 'Arms' ? 'Arms (extra day)' : group}</Text>
            {checked && <View style={styles.checkmark}><Check size={12} color={theme.colors.accent} /></View>}
          </Pressable>;
        })}
      </View>
      <ActionButton label="Save workout" onPress={() => { void save(); }} busy={saving} disabled={!log} />
      {saved && <Text accessibilityRole="alert" style={styles.body}>Workout saved</Text>}
    </>}
    {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
    {week.showSummary && log && <View style={styles.summary}>
      <Text style={styles.heading}>What’s left this week</Text>
      <Text style={styles.body}>{remaining.length ? remaining.join(' · ') : 'All weekly workout groups covered.'}</Text>
    </View>}
    <EntrySheet
      visible={goalOpen}
      title="Weekly workout goal"
      label="Workout days per week"
      hint="Choose 1–6 days. Sunday is a rest day."
      value={goalInput}
      onChangeText={setGoalInput}
      onClose={() => setGoalOpen(false)}
      onSave={() => { void saveWeeklyGoal(); }}
      keyboardType="number-pad"
      error={goalError || undefined}
      busy={savingGoal}
    />
  </ScrollView>;
}

const makeStyles = (theme: AppTheme) => StyleSheet.create({
  content: { padding: theme.spacing.lg, paddingTop: theme.spacing.md, paddingBottom: 130, gap: theme.spacing.lg },
  title: { color: theme.colors.text, fontSize: theme.typography.size.title, fontWeight: '700' },
  heading: { color: theme.colors.text, fontSize: theme.typography.size.section, fontWeight: '600' },
  body: { color: theme.colors.muted, fontSize: theme.typography.size.body, lineHeight: theme.typography.lineHeight.body },
  groups: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  group: { minHeight: theme.size.touch, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, paddingHorizontal: theme.spacing.md, borderRadius: theme.radius.md, borderWidth: theme.border.hairline, borderColor: theme.colors.border, backgroundColor: theme.colors.surface },
  checked: { backgroundColor: theme.colors.elevated, borderColor: theme.colors.accent },
  checkmark: { position: 'absolute', top: 3, right: 3 },
  label: { color: theme.colors.text, fontSize: theme.typography.size.body },
  summary: { gap: theme.spacing.sm, padding: theme.spacing.md, borderRadius: theme.radius.md, backgroundColor: theme.colors.surface },
  error: { color: theme.colors.danger, fontSize: theme.typography.size.body },
});
