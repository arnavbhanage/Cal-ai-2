import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { localDay } from '../core/localDay';
import { deleteWeight, recordWeight } from '../db/activity';
import { loadDashboard, type WeightPoint } from '../db/dashboard';
import { weightSummary } from '../features/dashboard/summary';
import { useProfile } from '../features/profile/ProfileContext';
import { ActionButton, FormField } from '../ui/FormField';
import { ChoiceChip } from '../ui/ChoiceChip';
import { MetricCard } from '../ui/MetricCard';
import { WeightChart } from '../ui/WeightChart';
import type { AppTheme } from '../ui/theme';
import { useThemedStyles } from '../ui/ThemeProvider';

type Range = 7 | 30 | 90 | 'all';
const validDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T12:00:00`);
  return Number.isFinite(parsed.getTime()) && localDay(parsed).date === value;
};
const change = (value: number | null) => value === null ? 'No comparison' : `${value > 0 ? '+' : ''}${value.toFixed(1)} kg`;

export default function ProgressScreen() {
  const { styles } = useThemedStyles(makeStyles);
  const { profile } = useProfile();
  const [points, setPoints] = useState<WeightPoint[]>([]);
  const [today, setToday] = useState('');
  const [range, setRange] = useState<Range>(30);
  const [date, setDate] = useState('');
  const [weight, setWeight] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const refresh = useCallback(async () => {
    try {
      const now = new Date();
      const current = localDay(now).date;
      const monday = new Date(now); monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
      const data = await loadDashboard(current, localDay(monday).date);
      setPoints(data.weights); setToday(current); setDate(value => value || current);
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not load weight history'); }
  }, []);
  useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));
  const visible = range === 'all' ? points : points.filter(point => {
    if (!today) return false;
    const cutoff = new Date(`${today}T12:00:00`); cutoff.setDate(cutoff.getDate() - range + 1);
    return point.local_date >= localDay(cutoff).date && point.local_date <= today;
  });
  const summary = profile && today ? weightSummary(points, today, profile.starting_weight_kg) : null;
  const selected = points.find(point => point.local_date === date);
  async function save() {
    if (busy) return;
    const value = Number(weight);
    if (!validDate(date) || date > today) { setMessage('Choose a valid date up to today'); return; }
    if (!weight.trim() || !Number.isFinite(value) || value < 20 || value > 400) { setMessage('Enter a weight between 20 and 400 kg'); return; }
    setBusy(true); setMessage('');
    try { await recordWeight(date, value); await refresh(); setWeight(''); setMessage('Weight saved'); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Could not save weight'); }
    finally { setBusy(false); }
  }
  function confirmDelete() {
    if (!selected || busy) return;
    Alert.alert('Delete weight entry?', `Remove ${selected.kilograms.toFixed(1)} kg from ${date}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => { void (async () => {
        setBusy(true); setMessage('');
        try { await deleteWeight(date); await refresh(); setWeight(''); setMessage('Weight entry deleted'); }
        catch (error) { setMessage(error instanceof Error ? error.message : 'Could not delete weight'); }
        finally { setBusy(false); }
      })(); } },
    ]);
  }
  return <ScrollView contentContainerStyle={styles.content}>
    <Text accessibilityRole="header" style={styles.title}>Weight progress</Text>
    <Text style={styles.muted}>Your entries and seven day trend.</Text>
    <View style={styles.grid}>
      <View style={styles.half}><MetricCard label="Current" value={summary?.current === null || !summary ? 'No data' : `${summary.current.toFixed(1)} kg`} detail={`From start: ${change(summary?.change ?? null)}`} /></View>
      <View style={styles.half}><MetricCard label="Weekly average" value={summary?.weekAverage === null || !summary ? 'No data' : `${summary.weekAverage.toFixed(1)} kg`} detail={`Versus prior week: ${change(summary?.weeklyChange ?? null)}`} /></View>
    </View>
    <View style={styles.ranges}>{([7, 30, 90, 'all'] as const).map(value => <View key={value} style={styles.range}><ChoiceChip label={value === 'all' ? 'All' : `${value} days`} selected={range === value} onPress={() => setRange(value)} /></View>)}</View>
    <View style={styles.panel}>{profile && <WeightChart points={visible} startingWeight={profile.starting_weight_kg} targetWeight={profile.target_weight_kg} />}</View>
    <Text style={styles.heading}>Add or correct an entry</Text>
    <FormField label="Date (YYYY-MM-DD)" value={date} onChangeText={value => { setDate(value); setWeight(''); }} hint={selected ? `Recorded: ${selected.kilograms.toFixed(1)} kg` : 'One entry per date'} />
    <FormField label="Weight" value={weight} onChangeText={setWeight} keyboardType="decimal-pad" suffix="kg" />
    <ActionButton label={selected ? 'Update weight' : 'Save weight'} onPress={() => { void save(); }} busy={busy} />
    {selected && <ActionButton label="Delete this entry" variant="ghost" onPress={confirmDelete} disabled={busy} />}
    <Text style={styles.heading}>History</Text>
    {points.length === 0 && <Text style={styles.muted}>No weight entries yet.</Text>}
    {[...points].reverse().map(point => <Pressable key={point.local_date} accessibilityRole="button" accessibilityLabel={`Edit ${point.local_date}, ${point.kilograms.toFixed(1)} kilograms`} style={styles.row} onPress={() => { setDate(point.local_date); setWeight(point.kilograms.toString()); }}><Text style={styles.rowText}>{point.local_date}</Text><Text style={styles.rowText}>{point.kilograms.toFixed(1)} kg</Text></Pressable>)}
    {!!message && <Text accessibilityRole="alert" style={styles.message}>{message}</Text>}
  </ScrollView>;
}
const makeStyles = (theme: AppTheme) => StyleSheet.create({
  content: { padding: theme.spacing.lg, paddingBottom: 100, gap: theme.spacing.md },
  title: { color: theme.colors.text, fontSize: theme.typography.size.title, fontWeight: '700' },
  heading: { color: theme.colors.text, fontSize: theme.typography.size.section, fontWeight: '700' },
  muted: { color: theme.colors.muted, fontSize: theme.typography.size.label },
  grid: { flexDirection: 'row', gap: theme.spacing.sm },
  half: { flex: 1 },
  ranges: { flexDirection: 'row', gap: theme.spacing.xs },
  range: { flex: 1 },
  panel: { padding: theme.spacing.md, borderRadius: theme.radius.md, backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1 },
  row: { flexDirection: 'row', justifyContent: 'space-between', minHeight: theme.size.touch, alignItems: 'center', paddingHorizontal: theme.spacing.md, borderRadius: theme.radius.sm, backgroundColor: theme.colors.surface },
  rowText: { color: theme.colors.text, fontSize: theme.typography.size.body },
  message: { color: theme.colors.text, fontSize: theme.typography.size.label },
});
