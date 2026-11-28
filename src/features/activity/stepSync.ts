export async function cacheDailyStepReads(
  dates: { date: string; day: Date }[],
  read: (day: Date) => Promise<number | null>,
  save: (date: string, steps: number) => Promise<void>,
) {
  let updated = 0;
  let missing = 0;
  const errors: string[] = [];
  for (const { date, day } of dates) {
    try {
      const steps = await read(day);
      if (steps === null) { missing += 1; continue; }
      await save(date, steps);
      updated += 1;
    } catch (error) {
      errors.push(`${date}: ${error instanceof Error ? error.message : 'Read failed'}`);
    }
  }
  return { updated, missing, errors };
}
