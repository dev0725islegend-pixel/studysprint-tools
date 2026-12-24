import { describe, expect, it } from 'vitest';
import {
  addDaysISO,
  compareISO,
  daysBetweenISO,
  formatLongDate,
  formatShortWeekday,
  isWithinLastSevenDays,
  lastSevenDates,
  parseISODate,
  previousSevenDates,
  toISODate,
  todayISO,
} from './dates';
import { TODAY } from '../test/fixtures';

describe('local calendar date utilities', () => {
  it('parses valid calendar dates including leap days', () => {
    expect(parseISODate('2024-02-29')).toEqual({ year: 2024, month: 2, day: 29 });
    expect(parseISODate('2026-04-15')).toEqual({ year: 2026, month: 4, day: 15 });
  });

  it('rejects impossible dates and malformed strings', () => {
    for (const value of [
      '2025-02-29',
      '2026-13-01',
      '2026-04-31',
      '2026-00-10',
      '2026-4-15',
      '15/04/2026',
      '',
      '2026-04-15T00:00:00Z',
    ]) {
      expect(parseISODate(value)).toBeNull();
    }
  });

  it('formats local Date objects without UTC shifts', () => {
    expect(toISODate(new Date(2026, 3, 15, 0, 1))).toBe('2026-04-15');
    expect(toISODate(new Date(2026, 3, 15, 23, 59))).toBe('2026-04-15');
    expect(todayISO(new Date(2026, 11, 31, 23, 30))).toBe('2026-12-31');
  });

  it('adds days across month and year boundaries', () => {
    expect(addDaysISO('2026-04-15', -1)).toBe('2026-04-14');
    expect(addDaysISO('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDaysISO('2024-03-01', -1)).toBe('2024-02-29');
    expect(addDaysISO('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('computes whole-day differences safely across DST transitions', () => {
    expect(daysBetweenISO('2026-03-07', '2026-03-10')).toBe(3); // US DST spring forward
    expect(daysBetweenISO('2026-10-31', '2026-11-03')).toBe(3); // US DST fall back
    expect(daysBetweenISO(TODAY, TODAY)).toBe(0);
    expect(daysBetweenISO('2026-04-12', TODAY)).toBe(3);
    expect(daysBetweenISO(TODAY, '2026-04-12')).toBe(-3);
  });

  it('defines the last seven days as today plus six preceding days', () => {
    expect(lastSevenDates(TODAY)).toEqual([
      '2026-04-09',
      '2026-04-10',
      '2026-04-11',
      '2026-04-12',
      '2026-04-13',
      '2026-04-14',
      '2026-04-15',
    ]);
    expect(previousSevenDates(TODAY)).toEqual([
      '2026-04-02',
      '2026-04-03',
      '2026-04-04',
      '2026-04-05',
      '2026-04-06',
      '2026-04-07',
      '2026-04-08',
    ]);
  });

  it('checks inclusive seven-day boundaries', () => {
    expect(isWithinLastSevenDays('2026-04-09', TODAY)).toBe(true);
    expect(isWithinLastSevenDays(TODAY, TODAY)).toBe(true);
    expect(isWithinLastSevenDays('2026-04-08', TODAY)).toBe(false);
    expect(isWithinLastSevenDays('2026-04-16', TODAY)).toBe(false);
  });

  it('compares ISO dates lexicographically and formats labels', () => {
    expect(compareISO('2026-04-14', TODAY)).toBe(-1);
    expect(compareISO(TODAY, TODAY)).toBe(0);
    expect(compareISO(TODAY, '2026-04-14')).toBe(1);
    expect(formatShortWeekday(TODAY)).toBe('Wed');
    expect(formatLongDate(TODAY)).toBe('Wed, Apr 15, 2026');
  });
});
