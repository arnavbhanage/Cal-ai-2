import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { lastStepSync, listStepDays, recordSteps, type StepDay } from '../../db/activity';
import { healthConnectStatus, openHealthSettings, requestStepAccess, syncRecentSteps } from '../../features/activity/healthConnect';
import { ActionButton, FormField } from '../../ui/FormField';
import { theme } from '../../ui/theme';

const localDate = (date: Date) => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');

export default function ActivityScreen() {
  const [days, setDays] = useState<StepDay[]>([]);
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
      const [history, synced] = await Promise.all([listStepDays(localDate(start), localDate(current)), lastStepSync()]);
      setDays(history); setLastSync(synced);
      setDate(value => value || localDate(current));
      try {
        const status = await healthConnectStatus();
        setAvailable(status.available); setConnected(status.granted);
      } catch {
        setAvailable(false); setConnected(false);
      }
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
  return <ScrollView contentContainerStyle={styles.content}>
    <Text accessibilityRole="header" style={styles.title}>Activity</Text>
    <Text style={styles.heading}>Steps</Text>
    <Text style={styles.muted}>{connected ? 'Health Connect step access granted' : available ? 'Health Connect step access off' : 'Health Connect unavailable in this build or device'}</Text>
    <Text style={styles.muted}>Last successful sync: {lastSync ? new Date(lastSync).toLocaleString() : 'Never'}</Text>
    <Text style={styles.muted}>Steps stay on this device. Health Connect data is read only when you tap Sync. You can revoke access in Health Connect settings.</Text>
    {!connected && <ActionButton label="Connect Health Connect" onPress={() => { void run(async () => { const granted = await requestStepAccess(); if (!granted) throw new Error('Step permission was denied'); setMessage('Step access granted'); }); }} />}
    {available && <ActionButton label="Health Connect settings" onPress={() => { void run(openHealthSettings); }} />}
    {connected && <ActionButton label={busy ? 'Syncing…' : 'Sync last 7 days'} onPress={() => { void run(async () => { const result = await syncRecentSteps(); setMessage(`Updated ${result.updated} days, ${result.missing} without data${result.errors.length ? `, ${result.errors.length} failed` : ''}`); }); }} />}
    <Text style={styles.heading}>Manual fallback</Text>
    <FormField label="Date (YYYY-MM-DD)" value={date} onChangeText={setDate} />
    <FormField label="Steps" value={steps} onChangeText={setSteps} keyboardType="numeric" />
    <ActionButton label="Save manual steps" onPress={() => { void run(async () => { if (!steps.trim()) throw new Error('Enter a step count'); await recordSteps(date, Number(steps), 'manual'); setSteps(''); setMessage('Manual steps saved'); }); }} />
    <Text style={styles.muted}>If Health Connect later has a total for this date, that total is shown instead of the manual value.</Text>
    <Text style={styles.heading}>Recent days</Text>
    {days.length === 0 && <Text style={styles.muted}>No step history yet.</Text>}
    {days.map(day => <Text key={day.local_date} style={styles.row}>{day.local_date} · {day.steps.toLocaleString()} steps · {day.source === 'health_connect' ? 'Health Connect' : 'Manual'}</Text>)}
    {!!message && <Text style={styles.message}>{message}</Text>}
  </ScrollView>;
}

const styles = StyleSheet.create({
  content: { padding: theme.spacing.lg, gap: theme.spacing.md },
  title: { color: theme.colors.text, fontSize: 28, fontWeight: '700' },
  heading: { color: theme.colors.text, fontSize: 20, fontWeight: '700' },
  muted: { color: theme.colors.muted, fontSize: 15 },
  row: { color: theme.colors.text, backgroundColor: theme.colors.surface, padding: theme.spacing.md, borderRadius: theme.radius.sm },
  message: { color: theme.colors.text, fontSize: 15 },
});
