import { describe, expect, it } from 'vitest';
import { EMPTY_FILTERS, filterSessions, getUniqueSubjects, hasActiveFilters, sessionsToCSV } from './filtering';
import { makeSession, TODAY } from '../test/fixtures';

const sessions = [
  makeSession({ id: '1', date: TODAY, subject: 'Mathematics', minutes: 40 }),
  makeSession({ id: '2', date: '2026-04-12', subject: 'Applied Mathematics', minutes: 60 }),
  makeSession({ id: '3', date: '2026-04-10', subject: 'Biology', minutes: 25 }),
  makeSession({ id: '4', date: '2026-04-08', subject: 'Physics', minutes: 90 }),
];

describe('search and filtering', () => {
  it('matches subjects partially and case-insensitively', () => {
    expect(filterSessions(sessions, { ...EMPTY_FILTERS, query: '  math ' }).map((s) => s.id))
      .toEqual(['1', '2']);
    expect(filterSessions(sessions, { ...EMPTY_FILTERS, query: 'BIO' }).map((s) => s.id))
      .toEqual(['3']);
  });

  it('filters by exact subject selection', () => {
    expect(filterSessions(sessions, { ...EMPTY_FILTERS, subject: 'Biology' }).map((s) => s.id))
      .toEqual(['3']);
    expect(getUniqueSubjects(sessions)).toEqual(['Applied Mathematics', 'Biology', 'Mathematics', 'Physics']);
  });

  it('applies inclusive date ranges', () => {
    expect(filterSessions(sessions, { ...EMPTY_FILTERS, dateFrom: '2026-04-10', dateTo: '2026-04-12' }).map((s) => s.id))
      .toEqual(['2', '3']);
    expect(filterSessions(sessions, { ...EMPTY_FILTERS, dateTo: '2026-04-10' }).map((s) => s.id))
      .toEqual(['3', '4']);
  });

  it('combines search, subject and date filters', () => {
    expect(filterSessions(sessions, {
      query: 'math',
      subject: 'Applied Mathematics',
      dateFrom: '2026-04-11',
      dateTo: TODAY,
    }).map((s) => s.id)).toEqual(['2']);
    expect(filterSessions(sessions, {
      query: 'math',
      subject: 'Mathematics',
      dateFrom: TODAY,
      dateTo: TODAY,
    }).map((s) => s.id)).toEqual(['1']);
    expect(filterSessions(sessions, {
      query: 'biology',
      subject: 'Applied Mathematics',
      dateFrom: '2026-04-01',
      dateTo: TODAY,
    })).toEqual([]);
  });

  it('returns newest-first results and detects active filters for clearing', () => {
    expect(filterSessions(sessions, EMPTY_FILTERS).map((s) => s.id)).toEqual(['1', '2', '3', '4']);
    expect(hasActiveFilters(EMPTY_FILTERS)).toBe(false);
    expect(hasActiveFilters({ ...EMPTY_FILTERS, query: '   ' })).toBe(false);
    expect(hasActiveFilters({ ...EMPTY_FILTERS, dateFrom: '2026-04-10' })).toBe(true);
  });

  it('escapes CSV fields safely', () => {
    const csv = sessionsToCSV([makeSession({ id: 'x', date: TODAY, subject: 'Math, "Advanced"', minutes: 30 })]);
    expect(csv).toBe('Date,Subject,Minutes,Confidence\r\n2026-04-15,"Math, ""Advanced""",30,4');
  });
});
