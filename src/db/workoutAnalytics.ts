import { openDatabase } from './database';
import type { DayRecord, StrengthSet } from '../features/workout/analytics';

export async function listWorkoutDays(from: string, to: string) {
  const db = await openDatabase();
  return db.getAllAsync<DayRecord>(
    `SELECT s.id,s.local_date,s.template_id,t.name AS template_name,s.status,s.rescheduled_to,
      EXISTS(SELECT 1 FROM workout_sessions w WHERE w.scheduled_id=s.id AND w.finished_at IS NOT NULL) AS completed,
      (SELECT date(w.finished_at,'localtime') FROM workout_sessions w WHERE w.scheduled_id=s.id AND w.finished_at IS NOT NULL ORDER BY w.finished_at DESC LIMIT 1) AS completed_on
     FROM scheduled_workouts s LEFT JOIN workout_templates t ON t.id=s.template_id
     WHERE s.local_date BETWEEN ? AND ? ORDER BY s.local_date`, from, to,
  );
}

export async function skipWorkout(scheduleId: number) {
  const db = await openDatabase();
  await db.runAsync("UPDATE scheduled_workouts SET status='skipped',rescheduled_to=NULL WHERE id=? AND status='scheduled' AND NOT EXISTS(SELECT 1 FROM workout_sessions WHERE scheduled_id=? AND finished_at IS NOT NULL)", scheduleId, scheduleId);
}

export async function rescheduleWorkout(scheduleId: number, targetDate: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) throw new Error('Use YYYY-MM-DD');
  const db = await openDatabase();
  await db.withExclusiveTransactionAsync(async tx => {
    const source = await tx.getFirstAsync<{ local_date: string; template_id: number | null }>('SELECT local_date,template_id FROM scheduled_workouts WHERE id=?', scheduleId);
    if (!source || source.template_id === null || targetDate <= source.local_date) throw new Error('Choose a later date for this workout');
    if (await tx.getFirstAsync('SELECT id FROM scheduled_workouts WHERE local_date=?', targetDate)) throw new Error('Target date already has a plan');
    if (await tx.getFirstAsync('SELECT id FROM workout_sessions WHERE scheduled_id=? AND finished_at IS NOT NULL', scheduleId)) throw new Error('Completed workout cannot be rescheduled');
    await tx.runAsync("UPDATE scheduled_workouts SET status='rescheduled',rescheduled_to=? WHERE id=?", targetDate, scheduleId);
    await tx.runAsync("INSERT INTO scheduled_workouts(local_date,template_id,status) VALUES(?,?,'scheduled')", targetDate, source.template_id);
  });
}

export async function listStrengthSets() {
  const db = await openDatabase();
  return db.getAllAsync<StrengthSet>(
    `SELECT s.exercise_id,e.name AS exercise_name,date(w.finished_at,'localtime') AS local_date,s.weight,s.reps,s.warmup
     FROM exercise_sets s JOIN workout_sessions w ON w.id=s.session_id JOIN exercises e ON e.id=s.exercise_id
     WHERE w.finished_at IS NOT NULL ORDER BY w.finished_at,s.position`,
  );
}
