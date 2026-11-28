import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { classifyDay, personalRecords, strengthProgression, workoutAdherence, workoutStreak, type DayRecord, type StrengthSet } from '../features/workout/analytics';
import { listStrengthSets, listWorkoutDays, rescheduleWorkout, skipWorkout } from '../db/workoutAnalytics';
import { startWorkout } from '../db/workouts';
import { ActionButton, FormField } from '../ui/FormField';
import { ChoiceChip } from '../ui/ChoiceChip';
import { MetricCard } from '../ui/MetricCard';
import type { AppTheme } from '../ui/theme';
import { useThemedStyles } from '../ui/ThemeProvider';

const localDate = (date: Date) => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
export default function WorkoutInsights() {
  const { styles } = useThemedStyles(makeStyles);
  const router = useRouter();
  const [month, setMonth] = useState(() => localDate(new Date()).slice(0, 7));
  const [today, setToday] = useState(() => localDate(new Date()));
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
  const exerciseName = exerciseId === null ? null : exerciseNames.get(exerciseId);
  const [year, monthNumber] = month.split('-').map(Number);
  const firstWeekday = month ? (new Date(year, monthNumber - 1, 1).getDay() + 6) % 7 : 0;
  const daysInMonth = month ? new Date(year, monthNumber, 0).getDate() : 0;
  const cells = Array.from({ length: firstWeekday + daysInMonth }, (_, index) => index < firstWeekday ? null : `${month}-${String(index - firstWeekday + 1).padStart(2, '0')}`);
  const byDate = new Map(monthDays.map(day => [day.local_date, day]));
  function moveMonth(delta: number) { const [year, value] = month.split('-').map(Number); const d = new Date(year, value - 1 + delta, 1); setMonth(localDate(d).slice(0, 7)); setSelectedDate(null); }
  return <ScrollView contentContainerStyle={styles.content}>
    <Text style={styles.eyebrow}>TRAINING ANALYTICS</Text>
    <Text accessibilityRole="header" style={styles.title}>Workout insights</Text>
    <Text style={styles.muted}>Your schedule, consistency, and strength over time.</Text>
    <View style={styles.grid}>
      <View style={styles.half}><MetricCard label="This week" value={`${weekly.completed}/${weekly.scheduled}`} detail="Completed past plans" /></View>
      <View style={styles.half}><MetricCard label="This month" value={monthSummary.rate === null ? 'No plans' : `${Math.round(monthSummary.rate * 100)}%`} detail={`${monthSummary.missed} missed · ${monthSummary.skipped} skipped`} /></View>
    </View>
    <Text style={styles.muted}>Completed planned workout streak: {workoutStreak(days, today)}</Text>
    <View style={styles.monthNav}><ActionButton label="‹" variant="secondary" onPress={() => moveMonth(-1)} /><Text style={styles.heading}>{month ? new Date(year, monthNumber - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : 'Calendar'}</Text><ActionButton label="›" variant="secondary" onPress={() => moveMonth(1)} /></View>
    <View style={styles.calendar}>
      {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, index) => <Text key={index} style={styles.weekday}>{day}</Text>)}
      {cells.map((date, index) => date ? <Pressable key={date} accessibilityRole="button" accessibilityLabel={`${date}, ${byDate.get(date) ? classifyDay(byDate.get(date)!, today) : 'no plan'}`} onPress={() => setSelectedDate(date)} style={[styles.day, byDate.has(date) && styles.plannedDay, date === selectedDate && styles.selectedDay]}><Text style={styles.dayNumber}>{Number(date.slice(8))}</Text><Text style={styles.dayStatus}>{byDate.has(date) ? classifyDay(byDate.get(date)!, today).slice(0, 4) : '—'}</Text></Pressable> : <View key={`blank-${index}`} style={styles.day} />)}
    </View>
    {monthDays.length === 0 && <Text style={styles.muted}>No planned workouts this month.</Text>}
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
    <Text style={styles.muted}>Missed is assigned only after a scheduled day ends. Rest and future days stay separate.</Text>
    <Text style={styles.heading}>Strength progression</Text>
    {exerciseNames.size === 0 && <Text style={styles.muted}>Complete a workout with weighted sets to see strength trends.</Text>}
    <View style={styles.choices}>{[...exerciseNames].map(([id, name]) => <ChoiceChip key={id} label={name} selected={exerciseId === id} onPress={() => setExerciseId(id)} />)}</View>
    {exerciseId !== null && <>
      <Text style={styles.name}>{exerciseName}</Text>
      <Text style={styles.muted}>Working-set volume by day (kg × reps)</Text>
      <View style={styles.chart}>
        {points.slice(-8).map(point => <View key={point.date} style={styles.barColumn}>
          <View style={[styles.bar, { height: Math.max(2, 100 * point.volume / Math.max(1, ...points.map(value => value.volume))) }]} />
          <Text style={styles.barLabel}>{point.date.slice(5)}</Text>
        </View>)}
      </View>
      {points.slice(-8).map(point => <Text key={point.date} style={styles.muted}>{point.date} · {point.volume} kg reps · top {point.topWeight} kg · {point.topReps} reps</Text>)}
      <Text style={styles.heading}>Personal records</Text>
      {records.length === 0 && <Text style={styles.muted}>No records yet.</Text>}
      {records.slice(-8).map((record, index) => <Text key={index} style={styles.muted}>{record.date} · {record.kind} {record.value}</Text>)}
    </>}
    {!!message && <Text style={styles.error}>{message}</Text>}
  </ScrollView>;

}
const makeStyles = (theme: AppTheme) => StyleSheet.create({
  content: { padding: theme.spacing.lg, paddingBottom: 100, gap: theme.spacing.md },
  eyebrow: { color: theme.colors.accent, fontSize: theme.typography.size.caption, fontWeight: '700', letterSpacing: 1.5 },
  title: { color: theme.colors.text, fontSize: theme.typography.size.title, fontWeight: '700' },
  heading: { color: theme.colors.text, fontSize: theme.typography.size.section, fontWeight: '700' },
  row: { backgroundColor: theme.colors.surface, padding: theme.spacing.md, borderRadius: theme.radius.sm, gap: theme.spacing.xs },
  name: { color: theme.colors.text, fontSize: theme.typography.size.body, fontWeight: '600' },
  muted: { color: theme.colors.muted, fontSize: theme.typography.size.label, lineHeight: theme.typography.lineHeight.label },
  error: { color: theme.colors.danger, fontSize: theme.typography.size.label },
  grid: { flexDirection: 'row', gap: theme.spacing.sm },
  half: { flex: 1 },
  monthNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  calendar: { flexDirection: 'row', flexWrap: 'wrap' },
  weekday: { width: '14.28%', textAlign: 'center', color: theme.colors.muted, paddingVertical: theme.spacing.sm },
  day: { width: '14.28%', height: 58, alignItems: 'center', justifyContent: 'center', gap: 2, borderRadius: theme.radius.sm },
  plannedDay: { backgroundColor: theme.colors.surface },
  selectedDay: { borderWidth: 1.5, borderColor: theme.colors.accent },
  dayNumber: { color: theme.colors.text, fontSize: theme.typography.size.label, fontWeight: '600' },
  dayStatus: { color: theme.colors.muted, fontSize: theme.typography.size.caption },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  chart: { height: 140, flexDirection: 'row', alignItems: 'flex-end', gap: 8, padding: theme.spacing.md, backgroundColor: theme.colors.surface, borderRadius: theme.radius.md },
  barColumn: { flex: 1, alignItems: 'center' },
  bar: { width: '80%', backgroundColor: theme.colors.chart.workout, borderRadius: 4 },
  barLabel: { color: theme.colors.muted, fontSize: 10 },
});
