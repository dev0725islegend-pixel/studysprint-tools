import { compareISO } from './dates';
import { sortSessionsNewestFirst } from './storage';
import type { FilterState, StudySession } from './types';

export const EMPTY_FILTERS: FilterState = {
  query: '',
  subject: '',
  dateFrom: '',
  dateTo: '',
};

export function hasActiveFilters(filters: FilterState): boolean {
  return Boolean(
    filters.query.trim() ||
    filters.subject ||
    filters.dateFrom ||
    filters.dateTo,
  );
}

/** Unique subject names from all records, sorted alphabetically (case-insensitive). */
export function getUniqueSubjects(sessions: readonly StudySession[]): string[] {
  const set = new Set<string>();
  for (const session of sessions) set.add(session.subject);
  return [...set].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
}

/**
 * Applies search (case-insensitive partial subject match), exact subject
 * selection and an inclusive local date range. Returns newest-first results.
 */
export function filterSessions(
  sessions: readonly StudySession[],
  filters: FilterState,
): StudySession[] {
  const needle = filters.query.trim().toLowerCase();
  const matches = sessions.filter((session) => {
    if (needle && !session.subject.toLowerCase().includes(needle)) return false;
    if (filters.subject && session.subject !== filters.subject) return false;
    if (filters.dateFrom && compareISO(session.date, filters.dateFrom) < 0) return false;
    if (filters.dateTo && compareISO(session.date, filters.dateTo) > 0) return false;
    return true;
  });
  return sortSessionsNewestFirst(matches);
}

/** Exports sessions as RFC 4180-compatible CSV with a header row. */
export function sessionsToCSV(sessions: readonly StudySession[]): string {
  const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;
  const rows = sortSessionsNewestFirst(sessions).map((session) =>
    [session.date, escape(session.subject), String(session.minutes), String(session.confidence)].join(','),
  );
  return ['Date,Subject,Minutes,Confidence', ...rows].join('\r\n');
}
