import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { lastStepSync, listDistanceDays, listStepDays, recordSteps, type StepDay } from '../db/activity';
import { healthConnectStatus, openHealthSettings, requestStepAccess, syncRecentSteps } from '../features/activity/healthConnect';
import { stepTrends } from '../features/activity/stepTrends';
import { ActionButton, FormField } from '../ui/FormField';
import { ChoiceChip } from '../ui/ChoiceChip';
import { MetricCard } from '../ui/MetricCard';
import type { AppTheme } from '../ui/theme';
import { useThemedStyles } from '../ui/ThemeProvider';

const localDate = (date: Date) => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');

export default function ActivityScreen() {
  const { styles } = useThemedStyles(makeStyles);
  const [days, setDays] = useState<StepDay[]>([]);
  const [distances, setDistances] = useState<Awaited<ReturnType<typeof listDistanceDays>>>([]);
  const [today, setToday] = useState('');
  const [range, setRange] = useState<7 | 30>(7);
  const [selectedDate, setSelectedDate] = useState('');
  const [connected, setConnected] = useState(false);
  const [available, setAvailable] = useState(false);
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [date, setDate] = useState('');
  const [steps, setSteps] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const current = new Date();
      const start = new Date(current); start.setDate(current.getDate() - 29);
      const currentDate = localDate(current);
      const [history, synced, distance] = await Promise.all([listStepDays(localDate(start), currentDate), lastStepSync(), listDistanceDays(localDate(start), currentDate)]);
      setDays(history); setLastSync(synced); setToday(currentDate);
      setDistances(distance);
      setDate(value => value || currentDate);
      setSelectedDate(value => value || currentDate);
      try {
        const status = await healthConnectStatus();
        setAvailable(status.available); setConnected(status.granted);
      } catch { setAvailable(false); setConnected(false); }
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not load steps'); }
  }, []);
  useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));
  async function run(task: () => Promise<void>) {
    if (busy) return;
    setBusy(true); setMessage('');
    try { await task(); await refresh(); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Step operation failed'); }
    finally { setBusy(false); }
  }
  const observations = days.filter(day => {
    if (!today) return false;
    const cutoff = new Date(`${today}T12:00:00`); cutoff.setDate(cutoff.getDate() - range + 1);
    return day.local_date >= localDate(cutoff);
  });
  const trends = stepTrends(observations, today);
  const selected = days.find(day => day.local_date === selectedDate);
  const selectedDistance = distances.find(day => day.local_date === selectedDate)?.meters;
  const calendar = today ? Array.from({ length: range }, (_, index) => {
    const day = new Date(`${today}T12:00:00`); day.setDate(day.getDate() - range + 1 + index);
    return localDate(day);
  }) : [];
  const byDate = new Map(days.map(day => [day.local_date, day]));
  const maximum = Math.max(1, ...observations.map(day => Math.max(day.steps, day.goal ?? 0)));
  return <ScrollView contentContainerStyle={styles.content}>
    <Text accessibilityRole="header" style={styles.title}>Activity</Text>
    <Text style={styles.muted}>Your steps, measured or entered on this device.</Text>
    <View style={styles.grid}>
      <View style={styles.half}><MetricCard label="Average" value={trends.average === null ? 'No data' : Math.round(trends.average).toLocaleString()} detail={`${trends.observed} observed days`} /></View>
      <View style={styles.half}><MetricCard label="Goal days" value={trends.completionRate === null ? 'No goal data' : `${Math.round(trends.completionRate * 100)}%`} detail={`${trends.achieved} of ${trends.eligible} observed days`} /></View>
    </View>
    <Text style={styles.muted}>Current streak {trends.currentStreak} days · Longest {trends.longestStreak} days</Text>
    <View style={styles.grid}><View style={styles.half}><ChoiceChip label="7 days" selected={range === 7} onPress={() => setRange(7)} /></View><View style={styles.half}><ChoiceChip label="30 days" selected={range === 30} onPress={() => setRange(30)} /></View></View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chart}>
      {calendar.map(day => {
        const item = byDate.get(day);
        return <Pressable key={day} accessibilityRole="button" accessibilityLabel={`${day}, ${item ? `${item.steps} steps` : 'no data'}`} onPress={() => setSelectedDate(day)} style={styles.barColumn}>
          <View style={styles.barTrack}>{item && <View style={[styles.bar, { height: Math.max(3, item.steps / maximum * 100) }]} />}</View>
          <Text style={styles.barLabel}>{day.slice(8)}</Text>
        </Pressable>;
      })}
    </ScrollView>
    <Text style={styles.muted}>{selectedDate}: {selected ? `${selected.steps.toLocaleString()} steps · ${selected.source === 'health_connect' ? 'Health Connect' : 'Manual'}${selected.goal === null ? '' : ` · goal ${selected.goal.toLocaleString()}`}` : 'No recorded data'}</Text>
    {selectedDistance !== undefined && <Text style={styles.muted}>Recorded distance · {(selectedDistance / 1000).toFixed(2)} km</Text>}
    <Text style={styles.heading}>Health Connect</Text>
    <Text style={styles.muted}>{connected ? 'Step access granted' : available ? 'Step access off' : 'Unavailable in this build or device'}</Text>
    <Text style={styles.muted}>Last successful sync: {lastSync ? new Date(lastSync).toLocaleString() : 'Never'}</Text>
    <Text style={styles.muted}>Steps and recorded distance stay on this device. In Google Fit, enable sync with Health Connect and allow Fit to write the data you want to see here.</Text>
    {!connected && <ActionButton label="Connect Health Connect" onPress={() => { void run(async () => { if (!await requestStepAccess()) throw new Error('Step permission was denied'); setMessage('Step access granted'); }); }} />}
    {available && <ActionButton label="Health Connect settings" variant="secondary" onPress={() => { void run(openHealthSettings); }} />}
    {connected && <ActionButton label="Sync last 7 days" onPress={() => { void run(async () => { const result = await syncRecentSteps(); setMessage(`Updated ${result.updated} step days, ${result.missing} without data${result.errors.length ? `, ${result.errors.length} skipped after errors` : ''}${result.distance ? ` · Updated ${result.distance.updated} distance days` : ''}`); }); }} busy={busy} />}
    <Text style={styles.heading}>Manual fallback</Text>
    <FormField label="Date (YYYY-MM-DD)" value={date} onChangeText={setDate} />
    <FormField label="Steps" value={steps} onChangeText={setSteps} keyboardType="numeric" />
    <ActionButton label="Save manual steps" onPress={() => { void run(async () => { if (!steps.trim()) throw new Error('Enter a step count'); await recordSteps(date, Number(steps), 'manual'); setSteps(''); setMessage('Manual steps saved'); }); }} />
    <Text style={styles.muted}>A later Health Connect total replaces the displayed manual value; the two values are never added.</Text>
    <Text style={styles.heading}>Recent records</Text>
    {days.length === 0 && <Text style={styles.muted}>No step history yet.</Text>}
    {days.map(day => <Text key={day.local_date} style={styles.row}>{day.local_date} · {day.steps.toLocaleString()} steps · {day.source === 'health_connect' ? 'Health Connect' : 'Manual'}</Text>)}
    {!!message && <Text accessibilityRole="alert" style={styles.message}>{message}</Text>}
  </ScrollView>;
}

const makeStyles = (theme: AppTheme) => StyleSheet.create({
  content: { padding: theme.spacing.lg, gap: theme.spacing.md },
  title: { color: theme.colors.text, fontSize: theme.typography.size.title, fontWeight: '700' },
  heading: { color: theme.colors.text, fontSize: theme.typography.size.section, fontWeight: '700' },
  muted: { color: theme.colors.muted, fontSize: theme.typography.size.label, lineHeight: theme.typography.lineHeight.label },
  grid: { flexDirection: 'row', gap: theme.spacing.sm },
  half: { flex: 1 },
  chart: { alignItems: 'flex-end', gap: theme.spacing.xs, minHeight: 130 },
  barColumn: { width: 28, alignItems: 'center', gap: theme.spacing.xs },
  barTrack: { height: 104, width: 14, backgroundColor: theme.colors.elevated, borderRadius: theme.radius.pill, justifyContent: 'flex-end', overflow: 'hidden' },
  bar: { width: '100%', backgroundColor: theme.colors.chart.steps, borderRadius: theme.radius.pill },
  barLabel: { color: theme.colors.muted, fontSize: theme.typography.size.caption },
  row: { color: theme.colors.text, backgroundColor: theme.colors.surface, padding: theme.spacing.md, borderRadius: theme.radius.sm },
  message: { color: theme.colors.text, fontSize: theme.typography.size.label },
});
