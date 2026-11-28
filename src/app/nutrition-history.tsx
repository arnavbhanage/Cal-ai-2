import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { nutritionDays, type NutritionDay } from '../db/nutritionHistory';
import { ActionButton } from '../ui/FormField';
import { MetricCard } from '../ui/MetricCard';
import type { AppTheme } from '../ui/theme';
import { useThemedStyles } from '../ui/ThemeProvider';

const dateKey = (day: Date) => [day.getFullYear(), String(day.getMonth() + 1).padStart(2, '0'), String(day.getDate()).padStart(2, '0')].join('-');
export default function NutritionHistory() {
  const { styles } = useThemedStyles(makeStyles);
  const router = useRouter();
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [days, setDays] = useState<NutritionDay[]>([]);
  const [selected, setSelected] = useState(dateKey(new Date()));
  const [error, setError] = useState('');
  const from = dateKey(month);
  const to = dateKey(new Date(month.getFullYear(), month.getMonth() + 1, 0));
  const refresh = useCallback(async () => {
    try { setDays(await nutritionDays(from, to)); setError(''); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not load nutrition history'); }
  }, [from, to]);
  useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));
  const byDate = new Map(days.map(day => [day.local_date, day]));
  const blanks = (month.getDay() + 6) % 7;
  const cells = Array.from({ length: blanks + new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate() }, (_, index) => index < blanks ? null : dateKey(new Date(month.getFullYear(), month.getMonth(), index - blanks + 1)));
  const chosen = byDate.get(selected);
  const average = days.length ? days.reduce((sum, day) => sum + day.calories, 0) / days.length : null;
  const maximum = Math.max(1, ...days.map(day => day.calories));
  const changeMonth = (delta: number) => { setMonth(value => new Date(value.getFullYear(), value.getMonth() + delta, 1)); setSelected(''); };
  return <ScrollView contentContainerStyle={styles.content}>
    <Text accessibilityRole="header" style={styles.title}>Calorie history</Text>
    <Text style={styles.muted}>Logged meals across your calendar. Blank days have no food records.</Text>
    <View style={styles.nav}><ActionButton label="‹" variant="secondary" onPress={() => changeMonth(-1)} /><Text style={styles.heading}>{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</Text><ActionButton label="›" variant="secondary" onPress={() => changeMonth(1)} /></View>
    <View style={styles.calendar}>
      {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((label, index) => <Text key={index} style={styles.weekday}>{label}</Text>)}
      {cells.map((date, index) => date ? <Pressable key={date} accessibilityRole="button" accessibilityLabel={`${date}, ${byDate.get(date) ? `${Math.round(byDate.get(date)!.calories)} calories logged` : 'no food logged'}`} onPress={() => setSelected(date)} style={[styles.day, selected === date && styles.selected, byDate.has(date) && styles.logged]}>
        <Text style={styles.dayNumber}>{Number(date.slice(8))}</Text><Text style={styles.dayCalories}>{byDate.has(date) ? Math.round(byDate.get(date)!.calories) : '—'}</Text>
      </Pressable> : <View key={`blank-${index}`} style={styles.day} />)}
    </View>
    {!!error && <Text accessibilityRole="alert" style={styles.muted}>{error}</Text>}
    <View style={styles.grid}><View style={styles.half}><MetricCard label="Logged days" value={String(days.length)} detail="This month" /></View><View style={styles.half}><MetricCard label="Daily average" value={average === null ? 'No data' : `${Math.round(average)} kcal`} detail="On logged days" /></View></View>
    <Text style={styles.heading}>Daily intake</Text>
    {days.length === 0 ? <Text style={styles.muted}>No food logged this month.</Text> : <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chart}>{days.map(day => <Pressable key={day.local_date} accessibilityRole="button" accessibilityLabel={`${day.local_date}, ${Math.round(day.calories)} calories`} onPress={() => setSelected(day.local_date)} style={styles.barColumn}><View style={styles.barTrack}><View style={[styles.bar, { height: `${Math.max(3, day.calories / maximum * 100)}%` }]} /></View><Text style={styles.barLabel}>{day.local_date.slice(8)}</Text></Pressable>)}</ScrollView>}
    {!!selected && <View style={styles.panel}><Text style={styles.heading}>{selected}</Text>
      <Text style={styles.muted}>{chosen ? `${Math.round(chosen.calories)} kcal · ${chosen.meal_count} food entries` : 'No food logged'}</Text>
      {chosen && <><Text style={styles.muted}>Target {chosen.calorie_goal === null ? 'not set' : `${Math.round(chosen.calorie_goal)} kcal`}{chosen.calorie_goal === null ? '' : ` · ${Math.round(chosen.calorie_goal - chosen.calories)} kcal ${chosen.calories <= chosen.calorie_goal ? 'remaining' : 'above target'}`}</Text>
        <Text style={styles.muted}>Protein {chosen.protein === null ? 'unknown' : `${Math.round(chosen.protein)} g`} · Carbs {chosen.carbs === null ? 'unknown' : `${Math.round(chosen.carbs)} g`} · Fat {chosen.fat === null ? 'unknown' : `${Math.round(chosen.fat)} g`}</Text>
        <Text style={styles.muted}>Macro data: protein {chosen.protein_known}/{chosen.meal_count}, carbs {chosen.carbs_known}/{chosen.meal_count}, fat {chosen.fat_known}/{chosen.meal_count} entries.</Text></>}
      <ActionButton label={chosen ? 'View and edit meals' : 'Add a meal for this day'} onPress={() => router.push({ pathname: '/(tabs)/food', params: { date: selected } })} />
    </View>}
  </ScrollView>;
}
const makeStyles = (theme: AppTheme) => StyleSheet.create({
  content: { padding: theme.spacing.lg, gap: theme.spacing.md, paddingBottom: 100 },
  title: { color: theme.colors.text, fontSize: theme.typography.size.title, fontWeight: '700' },
  heading: { color: theme.colors.text, fontSize: theme.typography.size.section, fontWeight: '700' },
  muted: { color: theme.colors.muted, fontSize: theme.typography.size.label, lineHeight: theme.typography.lineHeight.label },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  calendar: { flexDirection: 'row', flexWrap: 'wrap' },
  weekday: { width: '14.28%', textAlign: 'center', color: theme.colors.muted, paddingVertical: theme.spacing.sm },
  day: { width: '14.28%', height: 58, justifyContent: 'center', alignItems: 'center', borderRadius: theme.radius.sm, gap: 2 },
  logged: { backgroundColor: theme.colors.surface },
  selected: { borderWidth: 1.5, borderColor: theme.colors.accent },
  dayNumber: { color: theme.colors.text, fontSize: theme.typography.size.label, fontWeight: '600' },
  dayCalories: { color: theme.colors.muted, fontSize: theme.typography.size.caption },
  grid: { flexDirection: 'row', gap: theme.spacing.sm }, half: { flex: 1 },
  chart: { height: 128, alignItems: 'flex-end', gap: theme.spacing.sm },
  barColumn: { width: 30, alignItems: 'center', gap: theme.spacing.xs },
  barTrack: { width: 16, height: 100, borderRadius: theme.radius.pill, backgroundColor: theme.colors.elevated, justifyContent: 'flex-end', overflow: 'hidden' },
  bar: { width: '100%', backgroundColor: theme.colors.chart.calories, borderRadius: theme.radius.pill },
  barLabel: { color: theme.colors.muted, fontSize: theme.typography.size.caption },
  panel: { backgroundColor: theme.colors.surface, padding: theme.spacing.md, borderRadius: theme.radius.md, gap: theme.spacing.sm },
});
