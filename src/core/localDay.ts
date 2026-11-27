/** Local calendar date and half-open interval [start, end) containing the instant. */
export function localDay(instant: Date) {
  if (!Number.isFinite(instant.getTime())) {
    throw new RangeError('Expected a valid date');
  }

  const year = instant.getFullYear();
  const month = String(instant.getMonth() + 1).padStart(2, '0');
  const day = String(instant.getDate()).padStart(2, '0');
  const start = new Date(instant);
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  // Midnight can be skipped on a clock change. Resolve the next midnight independently.
  end.setHours(0, 0, 0, 0);

  return { date: `${String(year).padStart(4, '0')}-${month}-${day}`, start, end };
}
