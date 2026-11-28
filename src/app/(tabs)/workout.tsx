import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { createExercise, searchExercises, type Exercise } from '../../db/exercises';
import { completeWorkout, createWorkoutTemplate, getActiveSession, getRoutineExercises, listSchedule, listSessionSets, listWorkoutHistory, listWorkoutTemplates, previousSet, renameWorkoutTemplate, saveRoutineExercises, saveSet, scheduleWeekday, scheduleWorkout, setRestTimer, startWorkout, type ExerciseSet, type WorkoutSchedule, type WorkoutSession, type WorkoutTemplate } from '../../db/workouts';
import { ActionButton, FormField } from '../../ui/FormField';
import { theme } from '../../ui/theme';

const today = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
const numberOrNull = (value: string) => value.trim() ? Number(value) : null;
const elapsed = (start: string, now: number) => Math.max(0, Math.floor((now - Date.parse(start)) / 1000));
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export default function WorkoutScreen() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [name, setName] = useState('');
  const [muscle, setMuscle] = useState('');
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [message, setMessage] = useState('');
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([]);
  const [templateName, setTemplateName] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [editingTemplateId, setEditingTemplateId] = useState<number | null>(null);
  const [scheduleDate, setScheduleDate] = useState(today());
  const [schedule, setSchedule] = useState<WorkoutSchedule[]>([]);
  const [session, setSession] = useState<WorkoutSession | null>(null);
  const [sets, setSets] = useState<ExerciseSet[]>([]);
  const [activeExercises, setActiveExercises] = useState<{ id: number; name: string }[]>([]);
  const [history, setHistory] = useState<WorkoutSession[]>([]);
  const [historyId, setHistoryId] = useState<number | null>(null);
  const [historySets, setHistorySets] = useState<ExerciseSet[]>([]);
  const [setExerciseId, setSetExerciseId] = useState<number | null>(null);
  const [setId, setSetId] = useState<number | null>(null);
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('');
  const [rpe, setRpe] = useState('');
  const [warmup, setWarmup] = useState(false);
  const [notes, setNotes] = useState('');
  const [restSeconds, setRestSeconds] = useState('90');
  const [now, setNow] = useState(0);

  const refresh = useCallback(async () => {
    try {
      const [found, routines, plans, active, past] = await Promise.all([searchExercises(query), listWorkoutTemplates(), listSchedule(today(), '9999-12-31'), getActiveSession(), listWorkoutHistory()]);
      setExercises(found); setTemplates(routines); setSchedule(plans); setSession(active); setHistory(past);
      setSets(active ? await listSessionSets(active.id) : []);
      setActiveExercises(active?.template_id ? await getRoutineExercises(active.template_id) : []);
      setMessage('');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not load workouts'); }
  }, [query]);
  useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  async function act(task: () => Promise<unknown>) { try { await task(); await refresh(); } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not save workout'); } }
  async function editTemplate(template: WorkoutTemplate) {
    try { setEditingTemplateId(template.id); setTemplateName(template.name); setSelectedIds((await getRoutineExercises(template.id)).map(e => e.id)); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Could not load routine'); }
  }
  async function saveTemplate() {
    await act(async () => {
      if (editingTemplateId !== null) { await renameWorkoutTemplate(editingTemplateId, templateName); await saveRoutineExercises(editingTemplateId, selectedIds); }
      else await createWorkoutTemplate(templateName, selectedIds);
      setTemplateName(''); setSelectedIds([]); setEditingTemplateId(null);
    });
  }
  function move(index: number, delta: number) {
    const next = [...selectedIds]; const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]]; setSelectedIds(next);
  }
  function editSet(item: ExerciseSet) {
    setSetId(item.id); setSetExerciseId(item.exercise_id); setWeight(item.weight?.toString() ?? ''); setReps(item.reps?.toString() ?? ''); setRpe(item.rpe?.toString() ?? ''); setWarmup(Boolean(item.warmup));
  }
  async function suggest(exerciseId: number) {
    try {
      const prior = await previousSet(exerciseId);
      setSetId(null); setSetExerciseId(exerciseId);
      setWeight(prior?.weight?.toString() ?? ''); setReps(prior?.reps?.toString() ?? ''); setRpe(prior?.rpe?.toString() ?? ''); setWarmup(Boolean(prior?.warmup));
      setMessage(prior ? 'Previous values filled. Review and save to confirm.' : 'No previous set found.');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not find previous set'); }
  }
  async function showHistory(id: number) { setHistoryId(id); setHistorySets(await listSessionSets(id)); }
  return <ScrollView contentContainerStyle={styles.content}>
    <Text accessibilityRole="header" style={styles.title}>Workouts</Text>
    <ActionButton label="Calendar and strength insights" onPress={() => router.push('/workout-insights')} />
    {session && <>
      <Text style={styles.heading}>Active: {session.template_name ?? 'Workout'}</Text>
      <Text style={styles.muted}>Elapsed {clock(elapsed(session.started_at, now))}</Text>
      {session.rest_started_at && <Text style={styles.muted}>Rest remaining {clock(Math.max(0, session.rest_seconds - elapsed(session.rest_started_at, now)))}</Text>}
      <FormField label="Rest seconds" value={restSeconds} onChangeText={setRestSeconds} keyboardType="numeric" />
      <ActionButton label="Start rest" onPress={() => { void act(() => setRestTimer(session.id, Number(restSeconds))); }} />
      <ActionButton label="Stop rest" onPress={() => { void act(() => setRestTimer(session.id, null)); }} />
      {sets.map(item => <Pressable key={item.id} onPress={() => editSet(item)} style={styles.row}><Text style={styles.name}>{item.exercise_name}: {item.weight ?? '—'} kg × {item.reps ?? '—'} {item.warmup ? '· Warm-up' : ''} {item.rpe === null ? '' : `· RPE ${item.rpe}`}</Text><Text style={styles.muted}>Tap to correct</Text></Pressable>)}
      <Text style={styles.heading}>{setId ? 'Correct set' : 'Log set'}</Text>
      {activeExercises.map(e => <ActionButton key={e.id} label={`Select ${e.name}`} onPress={() => { setSetExerciseId(e.id); setSetId(null); }} />)}
      <FormField label="Exercise ID" value={setExerciseId?.toString() ?? ''} onChangeText={v => setSetExerciseId(Number(v) || null)} keyboardType="numeric" />
      <ActionButton label="Use previous set values" onPress={() => { if (setExerciseId) void suggest(setExerciseId); }} />
      <FormField label="Weight (kg)" value={weight} onChangeText={setWeight} keyboardType="decimal-pad" />
      <FormField label="Reps" value={reps} onChangeText={setReps} keyboardType="numeric" />
      <FormField label="RPE (optional)" value={rpe} onChangeText={setRpe} keyboardType="decimal-pad" />
      <ActionButton label={warmup ? 'Warm-up: yes' : 'Warm-up: no'} onPress={() => setWarmup(v => !v)} />
      <ActionButton label={setId ? 'Update set' : 'Save set'} onPress={() => { if (setExerciseId) void act(async () => { await saveSet(session.id, setExerciseId, { weight: numberOrNull(weight), reps: numberOrNull(reps), rpe: numberOrNull(rpe), warmup }, setId ?? undefined); setSetId(null); setWeight(''); setReps(''); setRpe(''); }); }} />
      <FormField label="Workout notes" value={notes} onChangeText={setNotes} />
      <ActionButton label="Finish workout" onPress={() => { void act(() => completeWorkout(session.id, new Date().toISOString(), notes)); }} />
    </>}
    <Text style={styles.heading}>Routines</Text>
    {templates.map(t => <Pressable key={t.id} onPress={() => { void editTemplate(t); }} style={styles.row}><Text style={styles.name}>{t.name} · {t.exercise_count} exercises</Text><Text style={styles.muted}>Tap to edit order</Text></Pressable>)}
    <FormField label={editingTemplateId === null ? 'Routine name' : 'Edit routine'} value={templateName} onChangeText={setTemplateName} />
    {selectedIds.map((id, index) => <Text key={id} style={styles.name}>{index + 1}. {exercises.find(e => e.id === id)?.name ?? `Exercise ${id}`} <Text onPress={() => move(index, -1)}>↑</Text> <Text onPress={() => move(index, 1)}>↓</Text></Text>)}
    <ActionButton label={editingTemplateId === null ? 'Create routine' : 'Save routine'} onPress={() => { void saveTemplate(); }} />
    {editingTemplateId !== null && <ActionButton label="Cancel editing" onPress={() => { setEditingTemplateId(null); setTemplateName(''); setSelectedIds([]); }} />}
    {templates.map(t => <ActionButton key={t.id} label={`Start ${t.name}`} onPress={() => { void act(() => startWorkout(t.id)); }} />)}
    <Text style={styles.heading}>Schedule</Text>
    <FormField label="Date (YYYY-MM-DD)" value={scheduleDate} onChangeText={setScheduleDate} />
    {templates.map(t => <ActionButton key={t.id} label={`Plan ${t.name}`} onPress={() => { void act(() => scheduleWorkout(scheduleDate, t.id)); }} />)}
    {templates.map(t => <ActionButton key={t.id} label={`Repeat ${t.name} weekly for 8 weeks`} onPress={() => { void act(() => scheduleWeekday(scheduleDate, t.id)); }} />)}
    <ActionButton label="Plan rest day" onPress={() => { void act(() => scheduleWorkout(scheduleDate, null)); }} />
    {schedule.map(s => <Pressable key={s.id} onPress={() => { if (s.template_id) void act(() => startWorkout(s.template_id!, s.id)); }}><Text style={styles.muted}>{s.local_date}: {s.template_name ?? 'Rest'} {s.template_id ? '· Tap to start' : ''}</Text></Pressable>)}
    <Text style={styles.heading}>Exercise library</Text>
    <FormField label="Search by exercise or muscle" value={query} onChangeText={setQuery} />
    {exercises.map(e => <Pressable key={e.id} accessibilityRole="checkbox" accessibilityState={{ checked: selectedIds.includes(e.id) }} onPress={() => setSelectedIds(ids => ids.includes(e.id) ? ids.filter(id => id !== e.id) : [...ids, e.id])} style={styles.row}><Text style={styles.name}>{e.name}</Text><Text style={styles.muted}>{e.muscle_group ?? 'Other'} · {selectedIds.includes(e.id) ? 'Selected' : 'Tap to select'}</Text></Pressable>)}
    <Text style={styles.heading}>Add custom exercise</Text>
    <FormField label="Exercise name" value={name} onChangeText={setName} />
    <FormField label="Muscle group" value={muscle} onChangeText={setMuscle} />
    <ActionButton label="Save exercise" onPress={() => { void act(async () => { await createExercise(name, muscle); setName(''); setMuscle(''); }); }} />
    <Text style={styles.heading}>History</Text>
    {history.map(item => <Pressable key={item.id} onPress={() => { void showHistory(item.id); }} style={styles.row}><Text style={styles.name}>{item.template_name ?? 'Workout'} · {new Date(item.started_at).toLocaleDateString()}</Text><Text style={styles.muted}>Duration {clock(elapsed(item.started_at, Date.parse(item.finished_at!)))} · {item.notes || 'No notes'}</Text></Pressable>)}
    {historyId !== null && historySets.map(item => <Text key={item.id} style={styles.muted}>{item.exercise_name}: {item.weight ?? '—'} kg × {item.reps ?? '—'} {item.warmup ? 'warm-up' : ''}</Text>)}
    {!!message && <Text style={styles.error}>{message}</Text>}
  </ScrollView>;
}

const styles = StyleSheet.create({
  content: { padding: theme.spacing.lg, paddingBottom: 120, gap: theme.spacing.md },
  title: { color: theme.colors.text, fontSize: 28, fontWeight: '700' },
  heading: { color: theme.colors.text, fontSize: 20, fontWeight: '700' },
  row: { backgroundColor: theme.colors.surface, padding: theme.spacing.md, borderRadius: theme.radius.sm },
  name: { color: theme.colors.text, fontSize: 17, fontWeight: '600' },
  muted: { color: theme.colors.muted, fontSize: 15 },
  error: { color: theme.colors.danger, fontSize: 15 },
});
