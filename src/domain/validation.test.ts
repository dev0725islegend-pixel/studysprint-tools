import { describe, expect, it } from 'vitest';
import { isStoredSession, validateSessionInput } from './validation';
import { makeSession, TODAY } from '../test/fixtures';

const valid = {
  date: TODAY,
  subject: 'Mathematics',
  minutes: '45',
  confidence: '4',
};

describe('session input validation', () => {
  it('accepts valid records and trims unnecessary whitespace', () => {
    const result = validateSessionInput(
      { date: `  ${TODAY}  `, subject: '  Mathematics  ', minutes: ' 45 ', confidence: ' 4 ' },
      { today: TODAY },
    );
    expect(result).toEqual({
      ok: true,
      value: { date: TODAY, subject: 'Mathematics', minutes: 45, confidence: 4 },
    });
  });

  it('accepts numeric minutes and confidence', () => {
    const result = validateSessionInput(
      { date: TODAY, subject: 'Physics', minutes: 90, confidence: 5 },
      { today: TODAY },
    );
    expect(result.ok).toBe(true);
  });

  it('rejects blank required fields', () => {
    const result = validateSessionInput(
      { date: '', subject: '   ', minutes: '', confidence: '' },
      { today: TODAY },
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.date).toBeTruthy();
      expect(result.errors.subject).toBeTruthy();
      expect(result.errors.minutes).toBeTruthy();
      expect(result.errors.confidence).toBeTruthy();
    }
  });

  it('rejects invalid calendar dates and impossible future dates', () => {
    for (const date of ['2026-02-30', 'not-a-date', '2026-04-16']) {
      const result = validateSessionInput({ ...valid, date }, { today: TODAY });
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.errors.date).toBeTruthy();
    }
  });

  it('rejects negative, zero, decimal and non-numeric durations', () => {
    for (const minutes of ['-10', '0', '1.5', 'abc', '1e3', '1441', NaN]) {
      const result = validateSessionInput({ ...valid, minutes }, { today: TODAY });
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.errors.minutes).toBeTruthy();
    }
  });

  it('rejects confidence values outside integer 1..5', () => {
    for (const confidence of ['0', '6', '2.5', '-1', 'five']) {
      const result = validateSessionInput({ ...valid, confidence }, { today: TODAY });
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.errors.confidence).toBeTruthy();
    }
  });

  it('prevents exact duplicate submissions ignoring subject case and whitespace', () => {
    const existing = [makeSession({ id: 'a', date: TODAY, subject: 'Mathematics', minutes: 45, confidence: 4 })];
    const result = validateSessionInput(
      { date: TODAY, subject: '  mathematics ', minutes: 45, confidence: 4 },
      { today: TODAY, existing },
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.duplicate).toMatch(/already exists/);
  });

  it('excludes the edited session from duplicate checks', () => {
    const existing = [makeSession({ id: 'a', date: TODAY, subject: 'Mathematics', minutes: 45, confidence: 4 })];
    const result = validateSessionInput(valid, { today: TODAY, existing, excludeId: 'a' });
    expect(result.ok).toBe(true);
  });

  it('validates stored records strictly', () => {
    expect(isStoredSession(makeSession({ id: 'x', date: TODAY }))).toBe(true);
    expect(isStoredSession({ ...makeSession({ id: 'x', date: TODAY }), minutes: -5 })).toBe(false);
    expect(isStoredSession({ ...makeSession({ id: 'x', date: TODAY }), confidence: 9 })).toBe(false);
    expect(isStoredSession({ id: 'x', date: '2026-99-99', subject: 'Math', minutes: 10, confidence: 3, createdAt: 1 })).toBe(false);
    expect(isStoredSession(null)).toBe(false);
    expect(isStoredSession('session')).toBe(false);
  });
});
