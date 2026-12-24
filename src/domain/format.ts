/** Presentation helpers derived strictly from numeric values. */

export function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/** Exact minute-precise formatting, e.g. 7 -> "7h", 7.5 -> "7h 30m", 0.25 -> "15m". */
export function formatHours(hours: number): string {
  const totalMinutes = Math.round(Math.abs(hours) * 60);
  const wholeHours = Math.floor(totalMinutes / 60);
  const remainderMinutes = totalMinutes % 60;
  const sign = hours < 0 ? '-' : '';
  if (wholeHours === 0) return `${sign}${remainderMinutes}m`;
  if (remainderMinutes === 0) return `${sign}${wholeHours}h`;
  return `${sign}${wholeHours}h ${remainderMinutes}m`;
}

/** Compact decimal display used in dense chart labels, e.g. "2.5h". */
export function formatHoursDecimal(hours: number): string {
  return `${roundTo(hours, 1)}h`;
}

export function formatConfidence(value: number | null): string {
  return value === null ? '—' : `${roundTo(value, 1)} / 5`;
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function formatPercent(value: number): string {
  return `${Math.round(value)}%`;
}
