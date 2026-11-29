import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { loadWeeklyReport } from '../db/weeklyReport';
import { weeklySummary } from '../features/activity/weeklySummary';
import { groupsLeft, weeklyGroups, workoutDaysLogged, workoutWeek } from '../features/workout/groups';
import { MetricCard } from '../ui/MetricCard';
import { WeightChange } from '../ui/WeightChange';
import type { AppTheme } from '../ui/theme';
import { useThemedStyles } from '../ui/ThemeProvider';

type Report = ReturnType<typeof weeklySummary>;
const value = (number: number | null, suffix = '') => number === null ? 'No data' : `${Math.round(number).toLocaleString()}${suffix}`;
export default function WeeklyReport() {
  const { styles } = useThemedStyles(makeStyles);
  const [report, setReport] = useState<Report | null>(null);
  const [range, setRange] = useState('');
  const [training, setTraining] = useState<{ covered: number; remaining: readonly string[]; showSummary: boolean; days: number; goal: number | null } | null>(null);
  const [daysElapsed, setDaysElapsed] = useState(0);
  const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    try {
      const now = new Date();
      const { today: end, start, showSummary } = workoutWeek(now);
      const data = await loadWeeklyReport(start, end);
      setReport(weeklySummary(data, start, end, end));
      const remaining = groupsLeft(data.workoutLog);
      setTraining({ covered: weeklyGroups.length - remaining.length, remaining, showSummary, days: workoutDaysLogged(data.workoutLog), goal: data.workoutGoal });
      setDaysElapsed(now.getDay() || 7);
      setRange(`${start} to ${end}`); setError('');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not load weekly report'); }
  }, []);
  useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));
  return <ScrollView contentContainerStyle={styles.content}>
    <Text accessibilityRole="header" style={styles.title}>This week</Text>
    <Text style={styles.muted}>{range || 'Loading week'}</Text>
    {!!error && <Text accessibilityRole="alert" style={styles.muted}>{error}</Text>}
    {report && <>
      <Text style={styles.heading}>Nutrition</Text>
      <View style={styles.grid}>
        <View style={styles.half}><MetricCard label="Daily calories" value={value(report.calories, ' kcal')} detail={`Logged on ${report.loggedDays} of ${daysElapsed} days this week`} /></View>
        <View style={styles.half}><MetricCard label="Daily protein" value={value(report.protein, ' g')} detail={`${report.proteinKnown} of ${report.meals} meals have protein data`} /></View>
      </View>
      <Text style={styles.heading}>Activity</Text>
      <View style={styles.grid}>
        <View style={styles.half}><MetricCard label="Daily steps" value={value(report.averageSteps)} detail="Average on observed days" /></View>
        <View style={styles.half}><MetricCard label="Step goal days" value={`${report.achievedSteps}/${report.eligibleSteps}`} detail="Observed days with a goal" /></View>
      </View>
      <Text style={styles.heading}>Training</Text>
      {training && <MetricCard label="Workout groups" value={`${training.covered} of ${weeklyGroups.length} covered`} detail={training.showSummary && training.remaining.length ? `Left this week: ${training.remaining.join(', ')}` : undefined} />}
      {training && <Text style={styles.muted}>{training.goal === null ? `${training.days} workout days logged` : `${training.days} of ${training.goal} workout days logged`}</Text>}
      <Text style={styles.heading}>Weight & records</Text>
      <View style={styles.grid}>
        <View style={styles.half}><MetricCard label="Latest weight" value={report.latestWeight === null ? 'No entry this week' : `${report.latestWeight.toFixed(1)} kg`} detail={<><WeightChange value={report.weightChange} missing="No earlier comparison" />{report.weightChange !== null ? ' since prior entry' : ''}</>} /></View>
        {report.records.length > 0 && <View style={styles.half}><MetricCard label="New records" value={String(report.records.length)} detail="Weight or set volume bests" /></View>}
      </View>
      {report.records.slice(-5).map((record, index) => <Text key={index} style={styles.muted}>{record.date} · {record.kind} · {record.value}</Text>)}
      <Text style={styles.muted}>Averages use days with records. Missing days are not treated as zero. A week without an earlier weight entry has no weight comparison.</Text>
    </>}
  </ScrollView>;
}
const makeStyles = (theme: AppTheme) => StyleSheet.create({
  content: { padding: theme.spacing.lg, gap: theme.spacing.md, paddingBottom: 100 },
  title: { color: theme.colors.text, fontSize: theme.typography.size.title, fontWeight: '700' },
  heading: { color: theme.colors.text, fontSize: theme.typography.size.section, fontWeight: '700' },
  muted: { color: theme.colors.muted, fontSize: theme.typography.size.label, lineHeight: theme.typography.lineHeight.label },
  grid: { flexDirection: 'row', gap: theme.spacing.sm },
  half: { flex: 1 },
});
