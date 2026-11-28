import { openDatabase } from './database';

export type WorkoutTemplate = { id: number; name: string; exercise_count: number };
export type RoutineExercise = { id: number; name: string; position: number };
export type WorkoutSchedule = { id: number; local_date: string; template_id: number | null; template_name: string | null; status: string };
export type WorkoutSession = { id: number; template_id: number | null; template_name: string | null; scheduled_id: number | null; started_at: string; finished_at: string | null; notes: string | null; rest_started_at: string | null; rest_seconds: number };
export type ExerciseSet = { id: number; session_id: number; exercise_id: number; exercise_name: string; position: number; weight: number | null; reps: number | null; rpe: number | null; warmup: number; notes: string | null };

export async function createWorkoutTemplate(name: string, exerciseIds: number[]) {
  if (!name.trim() || !exerciseIds.length) throw new Error('Name and an exercise are required');
  const db = await openDatabase();
  let id = 0;
  await db.withExclusiveTransactionAsync(async tx => {
    id = (await tx.runAsync('INSERT INTO workout_templates(name) VALUES(?)', name.trim())).lastInsertRowId;
    for (const [position, exerciseId] of exerciseIds.entries()) await tx.runAsync('INSERT INTO template_exercises(template_id,exercise_id,position) VALUES(?,?,?)', id, exerciseId, position);
  });
  return id;
}
export async function listWorkoutTemplates() {
  const db = await openDatabase();
  return db.getAllAsync<WorkoutTemplate>('SELECT t.id,t.name,COUNT(e.exercise_id) AS exercise_count FROM workout_templates t LEFT JOIN template_exercises e ON e.template_id=t.id GROUP BY t.id ORDER BY t.name');
}
export async function getRoutineExercises(id: number) {
  const db = await openDatabase();
  return db.getAllAsync<RoutineExercise>('SELECT e.id,e.name,te.position FROM template_exercises te JOIN exercises e ON e.id=te.exercise_id WHERE te.template_id=? ORDER BY te.position', id);
}
export async function saveRoutineExercises(id: number, exerciseIds: number[]) {
  if (!exerciseIds.length || new Set(exerciseIds).size !== exerciseIds.length) throw new Error('Choose distinct exercises');
  const db = await openDatabase();
  await db.withExclusiveTransactionAsync(async tx => {
    await tx.runAsync('DELETE FROM template_exercises WHERE template_id=?', id);
    for (const [position, exerciseId] of exerciseIds.entries()) await tx.runAsync('INSERT INTO template_exercises(template_id,exercise_id,position) VALUES(?,?,?)', id, exerciseId, position);
  });
}
export async function renameWorkoutTemplate(id: number, name: string) {
  if (!name.trim()) throw new Error('Workout name is required');
  const db = await openDatabase();
  await db.runAsync('UPDATE workout_templates SET name=? WHERE id=?', name.trim(), id);
}
export async function scheduleWorkout(date: string, templateId: number | null) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Use YYYY-MM-DD');
  const parsed = new Date(`${date}T12:00:00`);
  if (Number.isNaN(parsed.getTime()) || [parsed.getFullYear(), String(parsed.getMonth() + 1).padStart(2, '0'), String(parsed.getDate()).padStart(2, '0')].join('-') !== date) throw new Error('Choose a valid date');
  const current = new Date();
  const today = [current.getFullYear(), String(current.getMonth() + 1).padStart(2, '0'), String(current.getDate()).padStart(2, '0')].join('-');
  if (date < today) throw new Error('Past schedules cannot be changed');
  const db = await openDatabase();
  await db.withExclusiveTransactionAsync(async tx => {
    const existing = await tx.getFirstAsync<{ id: number }>('SELECT id FROM scheduled_workouts WHERE local_date=? AND EXISTS (SELECT 1 FROM workout_sessions WHERE scheduled_id=scheduled_workouts.id)', date);
    if (existing) throw new Error('This day has a recorded workout');
    await tx.runAsync('DELETE FROM scheduled_workouts WHERE local_date=? AND NOT EXISTS (SELECT 1 FROM workout_sessions WHERE scheduled_id=scheduled_workouts.id)', date);
    await tx.runAsync('INSERT INTO scheduled_workouts(local_date,template_id,status) VALUES(?,?,?)', date, templateId, templateId === null ? 'rest' : 'scheduled');
  });
}
export async function listSchedule(from: string, to: string) {
  const db = await openDatabase();
  return db.getAllAsync<WorkoutSchedule>('SELECT s.*,t.name AS template_name FROM scheduled_workouts s LEFT JOIN workout_templates t ON t.id=s.template_id WHERE s.local_date BETWEEN ? AND ? ORDER BY s.local_date', from, to);
}
export async function scheduleWeekday(startDate: string, templateId: number | null, weeks = 8) {
  const start = new Date(`${startDate}T12:00:00`);
  if (Number.isNaN(start.getTime()) || weeks < 1 || weeks > 52) throw new Error('Choose a valid date and 1–52 weeks');
  for (let index = 0; index < weeks; index++) {
    const date = new Date(start);
    date.setDate(start.getDate() + index * 7);
    const local = [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
    await scheduleWorkout(local, templateId);
  }
}
export async function getActiveSession() {
  const db = await openDatabase();
  return db.getFirstAsync<WorkoutSession>('SELECT s.*,t.name AS template_name FROM workout_sessions s LEFT JOIN workout_templates t ON t.id=s.template_id WHERE s.finished_at IS NULL LIMIT 1');
}
export async function startWorkout(templateId: number, scheduledId: number | null = null) {
  const active = await getActiveSession();
  if (active) return active.id;
  const db = await openDatabase();
  return (await db.runAsync('INSERT INTO workout_sessions(template_id,scheduled_id,started_at) VALUES(?,?,?)', templateId, scheduledId, new Date().toISOString())).lastInsertRowId;
}
export async function listSessionSets(sessionId: number) {
  const db = await openDatabase();
  return db.getAllAsync<ExerciseSet>('SELECT s.*,e.name AS exercise_name FROM exercise_sets s JOIN exercises e ON e.id=s.exercise_id WHERE s.session_id=? ORDER BY s.position', sessionId);
}
export async function saveSet(sessionId: number, exerciseId: number, values: { weight: number | null; reps: number | null; rpe: number | null; warmup: boolean; notes?: string }, setId?: number) {
  if ((values.weight !== null && (!Number.isFinite(values.weight) || values.weight < 0)) || (values.reps !== null && (!Number.isInteger(values.reps) || values.reps < 0)) || (values.rpe !== null && (!Number.isFinite(values.rpe) || values.rpe < 0 || values.rpe > 10))) throw new Error('Check set values');
  const db = await openDatabase();
  if (setId) await db.runAsync('UPDATE exercise_sets SET weight=?,reps=?,rpe=?,warmup=?,notes=? WHERE id=? AND session_id=?', values.weight, values.reps, values.rpe, Number(values.warmup), values.notes ?? null, setId, sessionId);
  else await db.runAsync('INSERT INTO exercise_sets(session_id,exercise_id,position,weight,reps,rpe,warmup,notes) VALUES(?,?,(SELECT COALESCE(MAX(position)+1,0) FROM exercise_sets WHERE session_id=?),?,?,?,?,?)', sessionId, exerciseId, sessionId, values.weight, values.reps, values.rpe, Number(values.warmup), values.notes ?? null);
}
export async function previousSet(exerciseId: number) {
  const db = await openDatabase();
  return db.getFirstAsync<Pick<ExerciseSet, 'weight' | 'reps' | 'rpe' | 'warmup'>>('SELECT weight,reps,rpe,warmup FROM exercise_sets s JOIN workout_sessions w ON w.id=s.session_id WHERE s.exercise_id=? AND w.finished_at IS NOT NULL ORDER BY w.finished_at DESC,s.position DESC LIMIT 1', exerciseId);
}
export async function setRestTimer(sessionId: number, seconds: number | null) {
  if (seconds !== null && (!Number.isInteger(seconds) || seconds < 1 || seconds > 3600)) throw new Error('Rest timer must be 1–3600 seconds');
  const db = await openDatabase();
  await db.runAsync('UPDATE workout_sessions SET rest_started_at=?,rest_seconds=COALESCE(?,rest_seconds) WHERE id=? AND finished_at IS NULL', seconds === null ? null : new Date().toISOString(), seconds, sessionId);
}
export async function completeWorkout(sessionId: number, finishedAt: string, notes = '') {
  const db = await openDatabase();
  await db.runAsync('UPDATE workout_sessions SET finished_at=?,notes=?,rest_started_at=NULL WHERE id=? AND finished_at IS NULL', finishedAt, notes.trim() || null, sessionId);
}
export async function listWorkoutHistory() {
  const db = await openDatabase();
  return db.getAllAsync<WorkoutSession>('SELECT s.*,t.name AS template_name FROM workout_sessions s LEFT JOIN workout_templates t ON t.id=s.template_id WHERE s.finished_at IS NOT NULL ORDER BY s.finished_at DESC LIMIT 100');
}
