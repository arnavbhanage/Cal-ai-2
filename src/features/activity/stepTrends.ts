export type StepObservation = { local_date: string; steps: number; goal: number | null };
const previousDate = (date: string) => { const value = new Date(`${date}T12:00:00`); value.setDate(value.getDate() - 1); return [value.getFullYear(), String(value.getMonth() + 1).padStart(2, '0'), String(value.getDate()).padStart(2, '0')].join('-'); };

export function stepTrends(days: StepObservation[], today: string) {
  const ordered = days.filter(day => day.local_date <= today).sort((a, b) => a.local_date.localeCompare(b.local_date));
  const observed = ordered.length;
  const average = observed ? ordered.reduce((sum, day) => sum + day.steps, 0) / observed : null;
  const eligible = ordered.filter(day => day.goal !== null && day.goal > 0);
  const achieved = eligible.filter(day => day.steps >= day.goal!).length;
  let longest = 0;
  let running = 0;
  let previous = '';
  for (const day of ordered) {
    if (day.goal !== null && day.goal > 0 && day.steps >= day.goal) {
      running = previous === previousDate(day.local_date) ? running + 1 : 1;
      longest = Math.max(longest, running);
    } else running = 0;
    previous = day.local_date;
  }
  let current = 0;
  let expected = today;
  const latest = ordered.at(-1)?.local_date;
  if (latest !== today) expected = previousDate(today);
  for (const day of [...ordered].reverse()) {
    if (day.local_date !== expected || day.goal === null || day.goal <= 0 || day.steps < day.goal) break;
    current += 1;
    expected = previousDate(expected);
  }
  return { observed, average, achieved, eligible: eligible.length, completionRate: eligible.length ? achieved / eligible.length : null, currentStreak: current, longestStreak: longest };
}
