export type DayRecord = {
  id: number;
  local_date: string;
  template_id: number | null;
  template_name: string | null;
  status: 'scheduled' | 'skipped' | 'rescheduled' | 'rest';
  completed: boolean;
  completed_on: string | null;
  rescheduled_to: string | null;
};
export type DayStatus = 'completed' | 'missed' | 'skipped' | 'rescheduled' | 'rest' | 'today' | 'future';

export function classifyDay(day: DayRecord, today: string): DayStatus {
  if (day.completed) return 'completed';
  if (day.status === 'rest') return 'rest';
  if (day.status === 'skipped') return 'skipped';
  if (day.status === 'rescheduled') return 'rescheduled';
  if (day.local_date > today) return 'future';
  if (day.local_date === today) return 'today';
  return 'missed';
}

export function workoutAdherence(days: DayRecord[], today: string) {
  const relevant = days.filter(day => day.local_date < today && day.status !== 'rest' && day.status !== 'rescheduled');
  const completed = relevant.filter(day => classifyDay(day, today) === 'completed').length;
  const missed = relevant.filter(day => classifyDay(day, today) === 'missed').length;
  const skipped = relevant.filter(day => classifyDay(day, today) === 'skipped').length;
  return { completed, missed, skipped, scheduled: relevant.length, rate: relevant.length ? completed / relevant.length : null };
}

export function workoutStreak(days: DayRecord[], today: string) {
  const relevant = days.filter(day => day.local_date < today && day.status !== 'rest' && day.status !== 'rescheduled').sort((a, b) => b.local_date.localeCompare(a.local_date));
  let streak = 0;
  for (const day of relevant) {
    if (classifyDay(day, today) !== 'completed') break;
    streak += 1;
  }
  return streak;
}

export type StrengthSet = { exercise_id: number; exercise_name: string; local_date: string; weight: number | null; reps: number | null; warmup: number };
export function strengthProgression(sets: StrengthSet[], exerciseId: number) {
  const byDate = new Map<string, { volume: number; topWeight: number; topReps: number }>();
  for (const set of sets) {
    if (set.exercise_id !== exerciseId || set.warmup || set.weight === null || set.reps === null) continue;
    const point = byDate.get(set.local_date) ?? { volume: 0, topWeight: 0, topReps: 0 };
    point.volume += set.weight * set.reps;
    point.topWeight = Math.max(point.topWeight, set.weight);
    point.topReps = Math.max(point.topReps, set.reps);
    byDate.set(set.local_date, point);
  }
  return [...byDate].sort(([a], [b]) => a.localeCompare(b)).map(([date, values]) => ({ date, ...values }));
}
export function personalRecords(sets: StrengthSet[], exerciseId: number) {
  const ordered = sets.filter(set => set.exercise_id === exerciseId && !set.warmup && set.weight !== null && set.reps !== null).sort((a, b) => a.local_date.localeCompare(b.local_date));
  let maxWeight = -1;
  let maxVolume = -1;
  return ordered.flatMap(set => {
    const records: { date: string; kind: 'weight' | 'volume'; value: number }[] = [];
    if (set.weight! > maxWeight) { maxWeight = set.weight!; records.push({ date: set.local_date, kind: 'weight', value: maxWeight }); }
    const volume = set.weight! * set.reps!;
    if (volume > maxVolume) { maxVolume = volume; records.push({ date: set.local_date, kind: 'volume', value: maxVolume }); }
    return records;
  });
}
