import { classifyDay, workoutStreak, type DayRecord } from '../workout/analytics.ts';
import type { WeightPoint } from '../../db/dashboard';

export function weightSummary(points: WeightPoint[], today: string, startingWeight: number) {
  const ordered = points.filter(point => point.local_date <= today).sort((a, b) => a.local_date.localeCompare(b.local_date));
  const current = ordered.at(-1)?.kilograms ?? null;
  const anchor = new Date(`${today}T12:00:00`);
  const cutoff = (daysAgo: number) => { const date = new Date(anchor); date.setDate(anchor.getDate() - daysAgo); return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-'); };
  const average = (start: string, end: string) => {
    const values = ordered.filter(point => point.local_date >= start && point.local_date <= end).map(point => point.kilograms);
    return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
  };
  const weekAverage = average(cutoff(6), today);
  const previousWeekAverage = average(cutoff(13), cutoff(7));
  const change = current === null ? null : current - startingWeight;
  const weeklyChange = weekAverage !== null && previousWeekAverage !== null ? weekAverage - previousWeekAverage : null;
  return { current, change, weekAverage, previousWeekAverage, weeklyChange };
}

export function rollingWeight(points: WeightPoint[]) {
  const ordered = [...points].sort((a, b) => a.local_date.localeCompare(b.local_date));
  return ordered.map(point => {
    const date = new Date(`${point.local_date}T12:00:00`);
    date.setDate(date.getDate() - 6);
    const start = [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
    const window = ordered.filter(item => item.local_date >= start && item.local_date <= point.local_date);
    return { ...point, rollingAverage: window.length >= 3 ? window.reduce((sum, item) => sum + item.kilograms, 0) / window.length : null };
  });
}

export function weeklyWorkoutSummary(days: DayRecord[], today: string, weekStart: string, completedSessions: number) {
  const week = days.filter(day => day.local_date >= weekStart && day.local_date <= today);
  const relevant = week.filter(day => day.status !== 'rest' && day.status !== 'rescheduled' && (day.local_date < today || day.completed || day.status === 'skipped'));
  const plannedCompleted = relevant.filter(day => day.completed).length;
  const missed = relevant.filter(day => classifyDay(day, today) === 'missed').length;
  const skipped = relevant.filter(day => classifyDay(day, today) === 'skipped').length;
  const todayPlan = week.find(day => day.local_date === today) ?? null;
  return { completed: completedSessions, missed, skipped, adherence: relevant.length ? plannedCompleted / relevant.length : null, streak: workoutStreak(days, today) + (todayPlan?.completed ? 1 : 0), today: todayPlan };
}
