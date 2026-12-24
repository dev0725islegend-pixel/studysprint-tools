/** Accessible, color-blind-conscious categorical palette shared across charts. */
export const SUBJECT_COLORS = [
  '#6366f1', // indigo
  '#0ea5e9', // sky
  '#10b981', // emerald
  '#f59e0b', // amber
  '#ec4899', // pink
  '#8b5cf6', // violet
  '#14b8a6', // teal
  '#f97316', // orange
  '#64748b', // slate
] as const;

export function colorForIndex(index: number): string {
  return SUBJECT_COLORS[index % SUBJECT_COLORS.length] ?? SUBJECT_COLORS[0];
}
