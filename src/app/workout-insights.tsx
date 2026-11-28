import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { classifyDay, personalRecords, strengthProgression, workoutAdherence, workoutStreak, type DayRecord, type StrengthSet } from '../features/workout/analytics';
import { listStrengthSets, listWorkoutDays, rescheduleWorkout, skipWorkout } from '../db/workoutAnalytics';
import { startWorkout } from '../db/workouts';
import { ActionButton, FormField } from '../ui/FormField';
import { theme } from '../ui/theme';

const localDate = (date: Date) => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
export default function WorkoutInsights() {
  const router = useRouter();
  const [month, setMonth] = useState('');
  const [today, setToday] = useState('');
  const [days, setDays] = useState<DayRecord[]>([]);
  const [sets, setSets] = useState<StrengthSet[]>([]);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [targetDate, setTargetDate] = useState('');
  const [exerciseId, setExerciseId] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const refresh = useCallback(async () => {
    try {
      const current = localDate(new Date()); setToday(current); setMonth(value => value || current.slice(0, 7));
      const [plans, strength] = await Promise.all([listWorkoutDays('0000-01-01', '9999-12-31'), listStrengthSets()]);
      setDays(plans); setSets(strength); setMessage('');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not load workout insights'); }
  }, []);
  useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));
  async function act(task: () => Promise<unknown>) { try { await task(); await refresh(); } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not change workout'); } }
  const monthDays = days.filter(day => day.local_date.startsWith(month));
  const selected = days.find(day => day.local_date === selectedDate);
  const monthSummary = workoutAdherence(monthDays, today);
  const weekStart = new Date(`${today}T12:00:00`); if (today) weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  const weekly = workoutAdherence(days.filter(day => day.local_date >= localDate(weekStart)), today);
  const exerciseNames = new Map(sets.map(set => [set.exercise_id, set.exercise_name]));
  const points = exerciseId === null ? [] : strengthProgression(sets, exerciseId);
  const records = exerciseId === null ? [] : personalRecords(sets, exerciseId);
  function moveMonth(delta: number) { const [year, value] = month.split('-').map(Number); const d = new Date(year, value - 1 + delta, 1); setMonth(localDate(d).slice(0, 7)); setSelectedDate(null); }
  return <ScrollView contentContainerStyle={styles.content}>
    <Text accessibilityRole="header" style={styles.title}>Workout insights</Text>
    <Text style={styles.heading}>Calendar · {month}</Text>
    <ActionButton label="Previous month" onPress={() => moveMonth(-1)} />
    <ActionButton label="Next month" onPress={() => moveMonth(1)} />
    {monthDays.length === 0 && <Text style={styles.muted}>No planned workouts this month.</Text>}
    {monthDays.map(day => <Pressable key={day.local_date} onPress={() => setSelectedDate(day.local_date)} style={styles.row}><Text style={styles.name}>{day.local_date} · {classifyDay(day, today)}</Text><Text style={styles.muted}>{day.template_name ?? 'Rest day'}</Text></Pressable>)}
    {selected && <>
      <Text style={styles.heading}>{selected.local_date}</Text>
      <Text style={styles.muted}>{selected.template_name ?? 'Rest'} · {classifyDay(selected, today)}{selected.completed_on ? ` · completed ${selected.completed_on}` : ''}{selected.rescheduled_to ? ` · moved to ${selected.rescheduled_to}` : ''}</Text>
      {selected.status !== 'rest' && !selected.completed && selected.status !== 'rescheduled' && <>
        <ActionButton label="Mark skipped" onPress={() => { void act(() => skipWorkout(selected.id)); }} />
        <FormField label="Move to date (YYYY-MM-DD)" value={targetDate} onChangeText={setTargetDate} />
        <ActionButton label="Reschedule" onPress={() => { void act(() => rescheduleWorkout(selected.id, targetDate)); }} />
        {selected.template_id !== null && <ActionButton label="Start planned workout" onPress={() => { void act(async () => { await startWorkout(selected.template_id!, selected.id); router.replace('/(tabs)/workout'); }); }} />}
      </>}
    </>}
    <Text style={styles.heading}>Adherence</Text>
    <Text style={styles.muted}>This week: {weekly.completed}/{weekly.scheduled} completed · {weekly.rate === null ? 'No scheduled days' : `${Math.round(weekly.rate * 100)}%`}</Text>
    <Text style={styles.muted}>This month: {monthSummary.completed}/{monthSummary.scheduled} completed · {monthSummary.missed} missed · {monthSummary.skipped} skipped · {monthSummary.rate === null ? 'No scheduled days' : `${Math.round(monthSummary.rate * 100)}%`}</Text>
    <Text style={styles.muted}>Completed planned workout streak: {workoutStreak(days, today)}</Text>
    <Text style={styles.heading}>Strength progression</Text>
    {[...exerciseNames].map(([id, name]) => <ActionButton key={id} label={name} onPress={() => setExerciseId(id)} />)}
    {exerciseId !== null && <>
      <Text style={styles.muted}>Working-set volume by day (kg × reps)</Text>
      <View style={styles.chart}>
        {points.slice(-8).map(point => <View key={point.date} style={styles.barColumn}>
          <View style={[styles.bar, { height: Math.max(2, 100 * point.volume / Math.max(1, ...points.map(value => value.volume))) }]} />
          <Text style={styles.barLabel}>{point.date.slice(5)}</Text>
        </View>)}
      </View>
      {points.map(point => <Text key={point.date} style={styles.muted}>{point.date} · {point.volume} kg reps · top {point.topWeight} kg · {point.topReps} reps</Text>)}
      <Text style={styles.heading}>Personal records</Text>
      {records.map((record, index) => <Text key={index} style={styles.muted}>{record.date} · {record.kind} {record.value}</Text>)}
    </>}
    {!!message && <Text style={styles.error}>{message}</Text>}
  </ScrollView>;

}
const styles = StyleSheet.create({
  content: { padding: theme.spacing.lg, gap: theme.spacing.md },
  title: { color: theme.colors.text, fontSize: 28, fontWeight: '700' },
  heading: { color: theme.colors.text, fontSize: 20, fontWeight: '700' },
  row: { backgroundColor: theme.colors.surface, padding: theme.spacing.md, borderRadius: theme.radius.sm },
  name: { color: theme.colors.text, fontSize: 17, fontWeight: '600' },
  muted: { color: theme.colors.muted, fontSize: 15 },
  error: { color: theme.colors.danger, fontSize: 15 },
  chart: { height: 140, flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  barColumn: { flex: 1, alignItems: 'center' },
  bar: { width: '80%', backgroundColor: theme.colors.text, borderRadius: 4 },
  barLabel: { color: theme.colors.muted, fontSize: 10 },
});
