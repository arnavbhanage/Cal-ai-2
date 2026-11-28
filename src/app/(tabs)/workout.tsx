import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { workoutAdherence, type DayRecord } from '../../features/workout/analytics';
import { listStrengthSets, listWorkoutDays } from '../../db/workoutAnalytics';
import { workoutPresets } from '../../features/workout/presets';
import { createExercise, searchExercises, type Exercise } from '../../db/exercises';
import { completeWorkout, createWorkoutTemplate, getActiveSession, getRoutineExercises, listSchedule, listSessionSets, listWorkoutHistory, listWorkoutTemplates, previousSet, renameWorkoutTemplate, saveRoutineExercises, saveSet, scheduleWeekday, scheduleWorkout, setRestTimer, startWorkout, type ExerciseSet, type WorkoutSchedule, type WorkoutSession, type WorkoutTemplate } from '../../db/workouts';
import { ActionButton, FormField } from '../../ui/FormField';
import { ChoiceChip } from '../../ui/ChoiceChip';
import { MetricCard } from '../../ui/MetricCard';
import type { AppTheme } from '../../ui/theme';
import { useThemedStyles } from '../../ui/ThemeProvider';

const today = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
const numberOrNull = (value: string) => value.trim() ? Number(value) : null;
const elapsed = (start: string, now: number) => Math.max(0, Math.floor((now - Date.parse(start)) / 1000));
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export default function WorkoutScreen() {
  const { styles } = useThemedStyles(makeStyles);
  const router = useRouter();
  const [section, setSection] = useState<'Today' | 'Routines' | 'Plan' | 'History'>('Today');
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState('');
  const [name, setName] = useState('');
  const [muscle, setMuscle] = useState('');
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [message, setMessage] = useState('');
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([]);
  const [templateName, setTemplateName] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [selectedNames, setSelectedNames] = useState<Record<number, string>>({});
  const [editingTemplateId, setEditingTemplateId] = useState<number | null>(null);
  const [scheduleDate, setScheduleDate] = useState(today());
  const [schedule, setSchedule] = useState<WorkoutSchedule[]>([]);
  const [workoutDays, setWorkoutDays] = useState<DayRecord[]>([]);
  const [strengthSets, setStrengthSets] = useState<Awaited<ReturnType<typeof listStrengthSets>>>([]);
  const [scheduleTemplateId, setScheduleTemplateId] = useState<number | null>(null);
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
  const [exerciseNotes, setExerciseNotes] = useState('');
  const [restSeconds, setRestSeconds] = useState('90');
  const [now, setNow] = useState(0);

  const refresh = useCallback(async () => {
    try {
      const now = new Date();
      const monday = new Date(now); monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
      const sunday = new Date(monday); sunday.setDate(monday.getDate() + 6);
      const start = [monday.getFullYear(), String(monday.getMonth() + 1).padStart(2, '0'), String(monday.getDate()).padStart(2, '0')].join('-');
      const end = [sunday.getFullYear(), String(sunday.getMonth() + 1).padStart(2, '0'), String(sunday.getDate()).padStart(2, '0')].join('-');
      const [found, routines, plans, active, past, days, strength] = await Promise.all([searchExercises(query), listWorkoutTemplates(), listSchedule(today(), '9999-12-31'), getActiveSession(), listWorkoutHistory(), listWorkoutDays(start, end), listStrengthSets()]);
      setExercises(found); setTemplates(routines); setSchedule(plans); setSession(active); setHistory(past); setWorkoutDays(days); setStrengthSets(strength);
      setSets(active ? await listSessionSets(active.id) : []);
      setActiveExercises(active?.template_id ? await getRoutineExercises(active.template_id) : []);
      setMessage('');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not load workouts'); }
  }, [query]);
  useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  async function act(task: () => Promise<unknown>) {
    if (busy) return;
    setBusy(true); setMessage('');
    try { await task(); await refresh(); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Could not save workout'); }
    finally { setBusy(false); }
  }
  async function editTemplate(template: WorkoutTemplate) {
    try { const routine = await getRoutineExercises(template.id); setEditingTemplateId(template.id); setTemplateName(template.name); setSelectedIds(routine.map(e => e.id)); setSelectedNames(Object.fromEntries(routine.map(e => [e.id, e.name]))); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Could not load routine'); }
  }
  async function saveTemplate() {
    await act(async () => {
      if (editingTemplateId !== null) { await renameWorkoutTemplate(editingTemplateId, templateName); await saveRoutineExercises(editingTemplateId, selectedIds); }
      else await createWorkoutTemplate(templateName, selectedIds);
      setTemplateName(''); setSelectedIds([]); setEditingTemplateId(null);
    });
  }
  async function addPreset(preset: (typeof workoutPresets)[number]) {
    await act(async () => {
      if (templates.some(item => item.name.toLowerCase() === preset.name.toLowerCase())) throw new Error('This routine already exists');
      const matches = await Promise.all(preset.exercises.map(name => searchExercises(name)));
      const ids = preset.exercises.map((name, index) => matches[index].find(item => item.name === name && !item.custom)?.id);
      if (ids.some(id => id === undefined)) throw new Error('Starter exercises are unavailable');
      await createWorkoutTemplate(preset.name, ids as number[]);
    });
  }
  function move(index: number, delta: number) {
    const next = [...selectedIds]; const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]]; setSelectedIds(next);
  }
  function editSet(item: ExerciseSet) {
    setSetId(item.id); setSetExerciseId(item.exercise_id); setWeight(item.weight?.toString() ?? ''); setReps(item.reps?.toString() ?? ''); setRpe(item.rpe?.toString() ?? ''); setWarmup(Boolean(item.warmup)); setExerciseNotes(item.notes ?? '');
  }
  async function suggest(exerciseId: number) {
    try {
      const prior = await previousSet(exerciseId);
      setSetId(null); setSetExerciseId(exerciseId);
      setWeight(prior?.weight?.toString() ?? ''); setReps(prior?.reps?.toString() ?? ''); setRpe(prior?.rpe?.toString() ?? ''); setWarmup(Boolean(prior?.warmup)); setExerciseNotes('');
      setMessage(prior ? 'Previous values filled. Review and save to confirm.' : 'No previous set found.');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not find previous set'); }
  }
  async function showHistory(id: number) { setHistoryId(id); setHistorySets(await listSessionSets(id)); }
  const todayPlan = schedule.find(item => item.local_date === today());
  const week = workoutAdherence(workoutDays, today());
  const weekStart = new Date(); weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7)); weekStart.setHours(0, 0, 0, 0);
  const completedThisWeek = history.filter(item => item.finished_at && Date.parse(item.finished_at) >= weekStart.getTime()).length;
  const selectedExerciseName = activeExercises.find(item => item.id === setExerciseId)?.name ?? exercises.find(item => item.id === setExerciseId)?.name;
  const priorSets = strengthSets.filter(item => item.exercise_id === setExerciseId && !item.warmup && item.weight !== null && item.reps !== null);
  const candidateWeight = numberOrNull(weight);
  const candidateReps = numberOrNull(reps);
  const bestWeight = priorSets.length ? Math.max(...priorSets.map(item => item.weight!)) : null;
  const bestVolume = priorSets.length ? Math.max(...priorSets.map(item => item.weight! * item.reps!)) : null;
  const recordHint = !warmup && candidateWeight !== null && candidateReps !== null && candidateReps > 0 && bestWeight !== null && bestVolume !== null
    ? candidateWeight > bestWeight ? 'Potential new weight record' : candidateWeight * candidateReps > bestVolume ? 'Potential new set-volume record' : null : null;
  return <ScrollView contentContainerStyle={styles.content}>
    <Text style={styles.eyebrow}>TRAINING</Text>
    <Text accessibilityRole="header" style={styles.title}>Workout</Text>
    <Text style={styles.muted}>Plan your training and record each set.</Text>
    <View style={styles.sections}>{(['Today', 'Routines', 'Plan', 'History'] as const).map(value => <ChoiceChip key={value} label={value} selected={section === value} onPress={() => setSection(value)} />)}</View>
    {section === 'Today' && <>
    <View style={styles.heroCard}>
      <Text style={styles.muted}>TODAY · {today()}</Text>
      <Text style={styles.heroTitle}>{session ? session.template_name ?? 'Workout in progress' : todayPlan?.template_name ?? (todayPlan?.status === 'rest' ? 'Rest day' : 'No workout planned')}</Text>
      <Text style={styles.muted}>{session ? `Active for ${clock(elapsed(session.started_at, now))}` : todayPlan?.status === 'rest' ? 'Recovery is part of your plan.' : todayPlan ? 'Your planned session is ready.' : 'Choose a routine or plan your week.'}</Text>
      {!session && todayPlan?.template_id && <ActionButton label="Start planned workout" onPress={() => { void act(() => startWorkout(todayPlan.template_id!, todayPlan.id)); }} busy={busy} />}
      {!session && !todayPlan?.template_id && templates.length > 0 && <ActionButton label="Choose a routine" variant="secondary" onPress={() => setSection('Routines')} />}
    </View>
    <View style={styles.grid}>
      <View style={styles.half}><MetricCard label="Completed" value={String(completedThisWeek)} detail="This week" /></View>
      <View style={styles.half}><MetricCard label="Adherence" value={week.rate === null ? 'No past plans' : `${Math.round(week.rate * 100)}%`} detail={`${week.missed} missed · ${week.skipped} skipped`} /></View>
    </View>
    <ActionButton label="Calendar and strength insights" variant="secondary" onPress={() => router.push('/workout-insights')} />
    {session && <View style={styles.session}>
      <Text style={styles.heading}>Active: {session.template_name ?? 'Workout'}</Text>
      <Text style={styles.muted}>Elapsed {clock(elapsed(session.started_at, now))}</Text>
      {session.rest_started_at && <Text style={styles.timer}>Rest {clock(Math.max(0, session.rest_seconds - elapsed(session.rest_started_at, now)))}</Text>}
      <FormField label="Rest seconds" value={restSeconds} onChangeText={setRestSeconds} keyboardType="numeric" />
      <View style={styles.grid}><View style={styles.half}><ActionButton label="Start rest" variant="secondary" onPress={() => { void act(() => setRestTimer(session.id, Number(restSeconds))); }} busy={busy} /></View><View style={styles.half}><ActionButton label="Stop rest" variant="ghost" onPress={() => { void act(() => setRestTimer(session.id, null)); }} busy={busy} /></View></View>
      <Text style={styles.heading}>Sets logged · {sets.length}</Text>
      {sets.length === 0 && <Text style={styles.muted}>Choose an exercise below to log your first set.</Text>}
      {sets.map(item => <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`Edit ${item.exercise_name} set`} onPress={() => editSet(item)} style={styles.row}><Text style={styles.name}>{item.exercise_name}</Text><Text style={styles.muted}>{item.weight ?? '—'} kg × {item.reps ?? '—'} reps {item.warmup ? '· Warm-up' : ''} {item.rpe === null ? '' : `· RPE ${item.rpe}`}</Text><Text style={styles.action}>Edit set</Text></Pressable>)}
      <Text style={styles.heading}>{setId ? 'Correct set' : 'Log set'}</Text>
      <View style={styles.sections}>{activeExercises.map(e => <ChoiceChip key={e.id} label={e.name} selected={setExerciseId === e.id} onPress={() => { setSetExerciseId(e.id); setSetId(null); setExerciseNotes(''); }} />)}</View>
      {activeExercises.length === 0 && <Text style={styles.muted}>This routine has no exercises. Edit it under Routines.</Text>}
      <Text style={styles.muted}>{selectedExerciseName ? `Selected: ${selectedExerciseName}` : 'Select an exercise'}</Text>
      <ActionButton label="Use previous set values" variant="secondary" disabled={!setExerciseId} onPress={() => { if (setExerciseId) void suggest(setExerciseId); }} />
      <FormField label="Weight (kg)" value={weight} onChangeText={setWeight} keyboardType="decimal-pad" />
      <FormField label="Reps" value={reps} onChangeText={setReps} keyboardType="numeric" />
      {!!recordHint && <Text style={styles.record}>{recordHint}</Text>}
      <FormField label="RPE (optional)" value={rpe} onChangeText={setRpe} keyboardType="decimal-pad" />
      <FormField label="Set notes (optional)" value={exerciseNotes} onChangeText={setExerciseNotes} />
      <ChoiceChip label="Warm-up set" selected={warmup} onPress={() => setWarmup(value => !value)} />
      <ActionButton label={setId ? 'Update set' : 'Save set'} disabled={!setExerciseId} busy={busy} onPress={() => { if (setExerciseId) void act(async () => { await saveSet(session.id, setExerciseId, { weight: numberOrNull(weight), reps: numberOrNull(reps), rpe: numberOrNull(rpe), warmup, notes: exerciseNotes }, setId ?? undefined); setSetId(null); setWeight(''); setReps(''); setRpe(''); setExerciseNotes(''); }); }} />
      <FormField label="Workout notes" value={notes} onChangeText={setNotes} />
      <ActionButton label="Finish workout" variant="secondary" onPress={() => Alert.alert('Finish workout?', `${sets.length} sets logged`, [{ text: 'Keep training', style: 'cancel' }, { text: 'Finish', onPress: () => { void act(() => completeWorkout(session.id, new Date().toISOString(), notes)); } }])} />
    </View>}
    </>}
    {section === 'Routines' && <>
    <Text style={styles.heading}>Your routines</Text>
    {templates.length === 0 && <Text style={styles.muted}>Create your first routine from the exercise library below.</Text>}
    <Text style={styles.muted}>Starter splits</Text>
    <View style={styles.sections}>{workoutPresets.map(preset => <ChoiceChip key={preset.name} label={`Add ${preset.name}`} selected={templates.some(item => item.name === preset.name)} onPress={() => { void addPreset(preset); }} />)}</View>
    {templates.map(t => <View key={t.id} style={styles.row}><Text style={styles.name}>{t.name}</Text><Text style={styles.muted}>{t.exercise_count} exercises</Text><View style={styles.grid}><View style={styles.half}><ActionButton label="Start" onPress={() => { void act(async () => { await startWorkout(t.id); setSection('Today'); }); }} busy={busy} /></View><View style={styles.half}><ActionButton label="Edit" variant="secondary" onPress={() => { void editTemplate(t); }} /></View></View></View>)}
    <Text style={styles.heading}>{editingTemplateId === null ? 'Build a routine' : 'Edit routine'}</Text>
    <FormField label={editingTemplateId === null ? 'Routine name' : 'Edit routine'} value={templateName} onChangeText={setTemplateName} />
    {selectedIds.map((id, index) => <View key={id} style={styles.orderRow}><Text style={styles.name}>{index + 1}. {selectedNames[id] ?? `Exercise ${id}`}</Text><Pressable accessibilityRole="button" accessibilityLabel="Move up" onPress={() => move(index, -1)} style={styles.orderButton}><Text style={styles.action}>↑</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel="Move down" onPress={() => move(index, 1)} style={styles.orderButton}><Text style={styles.action}>↓</Text></Pressable></View>)}
    <ActionButton label={editingTemplateId === null ? 'Create routine' : 'Save routine'} onPress={() => { void saveTemplate(); }} busy={busy} />
    {editingTemplateId !== null && <ActionButton label="Cancel editing" variant="ghost" onPress={() => { setEditingTemplateId(null); setTemplateName(''); setSelectedIds([]); }} />}
    <Text style={styles.heading}>Exercise library</Text>
    <FormField label="Search by exercise or muscle" value={query} onChangeText={setQuery} />
    {exercises.map(e => <Pressable key={e.id} accessibilityRole="checkbox" accessibilityState={{ checked: selectedIds.includes(e.id) }} onPress={() => { setSelectedNames(names => ({ ...names, [e.id]: e.name })); setSelectedIds(ids => ids.includes(e.id) ? ids.filter(id => id !== e.id) : [...ids, e.id]); }} style={styles.row}><Text style={styles.name}>{selectedIds.includes(e.id) ? '☑' : '☐'} {e.name}</Text><Text style={styles.muted}>{e.muscle_group ?? 'Other'}</Text></Pressable>)}
    <Text style={styles.heading}>Add custom exercise</Text>
    <FormField label="Exercise name" value={name} onChangeText={setName} />
    <FormField label="Muscle group" value={muscle} onChangeText={setMuscle} />
    <ActionButton label="Save exercise" variant="secondary" onPress={() => { void act(async () => { await createExercise(name, muscle); setName(''); setMuscle(''); }); }} busy={busy} />
    </>}
    {section === 'Plan' && <>
    <Text style={styles.heading}>Schedule</Text>
    <FormField label="Date (YYYY-MM-DD)" value={scheduleDate} onChangeText={setScheduleDate} />
    <Text style={styles.muted}>Choose a routine, then add it once or repeat it on this weekday for eight weeks.</Text>
    <View style={styles.sections}>{templates.map(t => <ChoiceChip key={t.id} label={t.name} selected={scheduleTemplateId === t.id} onPress={() => setScheduleTemplateId(t.id)} />)}</View>
    {templates.length === 0 && <ActionButton label="Create a routine first" variant="secondary" onPress={() => setSection('Routines')} />}
    <ActionButton label="Plan selected routine" disabled={!scheduleTemplateId} onPress={() => { if (scheduleTemplateId) void act(() => scheduleWorkout(scheduleDate, scheduleTemplateId)); }} busy={busy} />
    <ActionButton label="Repeat weekly for 8 weeks" variant="secondary" disabled={!scheduleTemplateId} onPress={() => { if (scheduleTemplateId) void act(() => scheduleWeekday(scheduleDate, scheduleTemplateId)); }} busy={busy} />
    <ActionButton label="Plan rest day" variant="ghost" onPress={() => { void act(() => scheduleWorkout(scheduleDate, null)); }} busy={busy} />
    <Text style={styles.heading}>Upcoming</Text>
    {schedule.length === 0 && <Text style={styles.muted}>No workouts planned yet.</Text>}
    {schedule.slice(0, 28).map(s => <Pressable key={s.id} accessibilityRole="button" accessibilityLabel={`${s.local_date}, ${s.template_name ?? 'rest day'}`} onPress={() => { if (s.template_id && s.local_date === today()) void act(async () => { await startWorkout(s.template_id!, s.id); setSection('Today'); }); }} style={styles.row}><Text style={styles.name}>{s.local_date} · {s.template_name ?? 'Rest day'}</Text><Text style={styles.muted}>{s.status}{s.local_date === today() && s.template_id ? ' · Tap to start' : ''}</Text></Pressable>)}
    <ActionButton label="Full workout calendar" variant="secondary" onPress={() => router.push('/workout-insights')} />
    </>}
    {section === 'History' && <>
    <Text style={styles.heading}>History</Text>
    {history.length === 0 && <Text style={styles.muted}>Completed workouts will appear here.</Text>}
    {history.map(item => <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`View ${item.template_name ?? 'workout'} from ${new Date(item.started_at).toLocaleDateString()}`} onPress={() => { void showHistory(item.id); }} style={styles.row}><Text style={styles.name}>{item.template_name ?? 'Workout'} · {new Date(item.started_at).toLocaleDateString()}</Text><Text style={styles.muted}>Duration {clock(elapsed(item.started_at, Date.parse(item.finished_at!)))} · {item.notes || 'No notes'}</Text></Pressable>)}
    {historyId !== null && <View style={styles.session}><Text style={styles.heading}>Session sets</Text>{historySets.map(item => <Text key={item.id} style={styles.muted}>{item.exercise_name}: {item.weight ?? '—'} kg × {item.reps ?? '—'} {item.warmup ? 'warm-up' : ''}</Text>)}</View>}
    </>}
    {!!message && <Text style={styles.error}>{message}</Text>}
  </ScrollView>;
}

const makeStyles = (theme: AppTheme) => StyleSheet.create({
  content: { padding: theme.spacing.lg, paddingBottom: 120, gap: theme.spacing.md },
  eyebrow: { color: theme.colors.accent, fontSize: theme.typography.size.caption, fontWeight: '700', letterSpacing: 1.5 },
  title: { color: theme.colors.text, fontSize: theme.typography.size.title, fontWeight: '700' },
  heading: { color: theme.colors.text, fontSize: theme.typography.size.section, fontWeight: '700' },
  heroTitle: { color: theme.colors.text, fontSize: theme.typography.size.title, fontWeight: '700' },
  heroCard: { backgroundColor: theme.colors.surface, padding: theme.spacing.lg, borderRadius: theme.radius.lg, borderWidth: 1, borderColor: theme.colors.border, gap: theme.spacing.md },
  sections: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  grid: { flexDirection: 'row', gap: theme.spacing.sm },
  half: { flex: 1 },
  session: { backgroundColor: theme.colors.surface, borderRadius: theme.radius.lg, padding: theme.spacing.md, gap: theme.spacing.md },
  timer: { color: theme.colors.accent, fontSize: theme.typography.size.hero, fontWeight: '700' },
  row: { backgroundColor: theme.colors.surface, padding: theme.spacing.md, borderRadius: theme.radius.sm, gap: theme.spacing.xs },
  orderRow: { backgroundColor: theme.colors.surface, padding: theme.spacing.sm, borderRadius: theme.radius.sm, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  orderButton: { minWidth: theme.size.touch, minHeight: theme.size.touch, alignItems: 'center', justifyContent: 'center' },
  action: { color: theme.colors.accent, fontSize: theme.typography.size.label, fontWeight: '700' },
  name: { color: theme.colors.text, fontSize: theme.typography.size.body, fontWeight: '600', flexShrink: 1 },
  muted: { color: theme.colors.muted, fontSize: theme.typography.size.label, lineHeight: theme.typography.lineHeight.label },
  error: { color: theme.colors.danger, fontSize: theme.typography.size.label },
  record: { color: theme.colors.success, fontSize: theme.typography.size.label, fontWeight: '700' },
});
