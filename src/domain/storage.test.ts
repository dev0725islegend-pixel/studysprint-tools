import { describe, expect, it } from 'vitest';
import {
  DEFAULT_WEEKLY_GOAL_HOURS,
  STORAGE_KEY,
  defaultAppData,
  loadAppData,
  sanitizeWeeklyGoal,
  saveAppData,
  sortSessionsNewestFirst,
  type StorageLike,
} from './storage';
import { makeSession, TODAY } from '../test/fixtures';

function memoryStorage(initial: Record<string, string> = {}): StorageLike {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, value),
  };
}

describe('versioned localStorage persistence', () => {
  it('returns defaults for empty storage', () => {
    const result = loadAppData(memoryStorage());
    expect(result.data).toEqual(defaultAppData());
    expect(result.warning).toBeNull();
    expect(result.recoveredFromLegacy).toBe(false);
  });

  it('saves and loads multiple records with settings', () => {
    const storage = memoryStorage();
    const sessions = [
      makeSession({ id: '1', date: '2026-04-10', createdAt: 100 }),
      makeSession({ id: '2', date: TODAY, createdAt: 200 }),
    ];
    const data = {
      ...defaultAppData(),
      sessions,
      settings: { weeklyGoalHours: 12.5, theme: 'dark' as const },
    };
    expect(saveAppData(data, storage)).toEqual({ ok: true });
    const loaded = loadAppData(storage);
    expect(loaded.data.sessions).toEqual([sessions[1], sessions[0]]);
    expect(loaded.data.settings).toEqual({ weeklyGoalHours: 12.5, theme: 'dark' });
    expect(loaded.data.version).toBe(2);
  });

  it('orders records newest-first by date then creation time', () => {
    const sorted = sortSessionsNewestFirst([
      makeSession({ id: 'old', date: '2026-04-01', createdAt: 999 }),
      makeSession({ id: 'today-b', date: TODAY, createdAt: 100 }),
      makeSession({ id: 'today-a', date: TODAY, createdAt: 200 }),
    ]);
    expect(sorted.map((s) => s.id)).toEqual(['today-a', 'today-b', 'old']);
  });

  it('handles corrupt JSON safely', () => {
    const result = loadAppData(memoryStorage({ [STORAGE_KEY]: '{not json' }));
    expect(result.data.sessions).toEqual([]);
    expect(result.warning).toBeTruthy();
  });

  it('preserves valid records while dropping malformed and duplicate-id entries', () => {
    const validOne = makeSession({ id: 'ok1', date: TODAY, subject: 'Biology', minutes: 30, confidence: 5 });
    const validTwo = makeSession({ id: 'ok2', date: '2026-04-12', subject: 'Physics', minutes: 45, confidence: 3 });
    const corrupt = {
      version: 2,
      sessions: [
        validOne,
        { ...validOne, minutes: -10 },
        { id: 'ok1', date: TODAY, subject: 'Duplicate ID', minutes: 10, confidence: 4, createdAt: 2 },
        validTwo,
        null,
        'garbage',
      ],
      settings: { weeklyGoalHours: 8, theme: 'dark' },
    };
    const result = loadAppData(memoryStorage({ [STORAGE_KEY]: JSON.stringify(corrupt) }));
    expect(result.data.sessions).toEqual([validOne, validTwo]);
    expect(result.droppedRecords).toBe(4);
    expect(result.data.settings.weeklyGoalHours).toBe(8);
  });

  it('migrates legacy array storage while preserving valid sessions', () => {
    const legacy = [makeSession({ id: 'legacy-1', date: TODAY, subject: 'Chemistry', minutes: 20, confidence: 2 })];
    const result = loadAppData(memoryStorage({ [STORAGE_KEY]: JSON.stringify(legacy) }));
    expect(result.recoveredFromLegacy).toBe(true);
    expect(result.data.sessions).toEqual(legacy);
    expect(result.data.settings.weeklyGoalHours).toBe(DEFAULT_WEEKLY_GOAL_HOURS);
  });

  it('falls back safely for invalid settings and sanitizes goal precision', () => {
    const result = loadAppData(memoryStorage({
      [STORAGE_KEY]: JSON.stringify({ version: 2, sessions: [], settings: { weeklyGoalHours: -5, theme: 'neon' } }),
    }));
    expect(result.data.settings).toEqual({ weeklyGoalHours: DEFAULT_WEEKLY_GOAL_HOURS, theme: 'light' });
    expect(sanitizeWeeklyGoal('12.37')).toBe(12.25);
    expect(sanitizeWeeklyGoal(0)).toBe(0);
    expect(sanitizeWeeklyGoal(500)).toBeNull();
    expect(sanitizeWeeklyGoal('abc')).toBeNull();
  });

  it('survives unavailable or throwing storage', () => {
    const throwing: StorageLike = {
      getItem: () => { throw new Error('blocked'); },
      setItem: () => { throw new Error('quota'); },
    };
    expect(loadAppData(throwing).warning).toMatch(/unavailable/);
    expect(saveAppData(defaultAppData(), throwing)).toEqual({ ok: false, error: expect.any(String) });
    expect(loadAppData(undefined).data.sessions).toEqual([]);
  });
});
