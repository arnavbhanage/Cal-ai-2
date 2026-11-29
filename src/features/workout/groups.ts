import { localDay } from '../../core/localDay.ts';

export const weeklyGroups = ['Chest', 'Tricep', 'Bicep', 'Back', 'Shoulder', 'Legs', 'Abs'] as const;
export const workoutGroups = [...weeklyGroups, 'Arms'] as const;
export type WorkoutGroup = typeof workoutGroups[number];
export type GroupLog = { local_date: string; muscle_group: WorkoutGroup };

export function workoutWeek(now: Date) {
  const day = now.getDay();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((day + 6) % 7));
  const saturday = new Date(monday);
  saturday.setDate(monday.getDate() + 5);
  return {
    today: localDay(now).date,
    start: localDay(monday).date,
    end: localDay(saturday).date,
    restDay: day === 0,
    showSummary: day === 6 || day === 0,
  };
}

export function groupsLeft(log: readonly GroupLog[]) {
  const trained = new Set(log.map(entry => entry.muscle_group));
  return weeklyGroups.filter(group => !trained.has(group));
}

export function workoutDaysLogged(log: readonly GroupLog[]) {
  return new Set(log.map(entry => entry.local_date)).size;
}
