import { compareISO } from './dates';
import type { AppData, AppSettings, StudySession, Theme } from './types';
import { isStoredSession } from './validation';

export const STORAGE_KEY = 'studysprint:data:v2';
export const STORAGE_VERSION = 2 as const;
export const DEFAULT_WEEKLY_GOAL_HOURS = 10;
export const MAX_WEEKLY_GOAL_HOURS = 200;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface LoadResult {
  data: AppData;
  recoveredFromLegacy: boolean;
  droppedRecords: number;
  warning: string | null;
}

export function defaultAppData(): AppData {
  return {
    version: STORAGE_VERSION,
    sessions: [],
    settings: { weeklyGoalHours: DEFAULT_WEEKLY_GOAL_HOURS, theme: 'light' },
  };
}

/** Sorts sessions by date descending, then creation time descending, then id. */
export function sortSessionsNewestFirst(sessions: readonly StudySession[]): StudySession[] {
  return [...sessions].sort((a, b) => {
    const byDate = compareISO(b.date, a.date);
    if (byDate !== 0) return byDate;
    if (b.createdAt !== a.createdAt) return b.createdAt - a.createdAt;
    return a.id.localeCompare(b.id);
  });
}

export function createSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `ss-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function sanitizeWeeklyGoal(value: unknown): number | null {
  const num = typeof value === 'string' ? Number(value.trim()) : value;
  if (typeof num !== 'number' || !Number.isFinite(num) || num < 0 || num > MAX_WEEKLY_GOAL_HOURS) {
    return null;
  }
  // Round to quarter hours so minute arithmetic stays exact and predictable.
  return Math.round(num * 4) / 4;
}

function sanitizeSettings(raw: unknown): AppSettings {
  const record = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const goal = sanitizeWeeklyGoal(record.weeklyGoalHours);
  const theme: Theme = record.theme === 'dark' ? 'dark' : 'light';
  return {
    weeklyGoalHours: goal ?? DEFAULT_WEEKLY_GOAL_HOURS,
    theme,
  };
}

function sanitizeSessions(raw: unknown): { sessions: StudySession[]; dropped: number } {
  if (!Array.isArray(raw)) return { sessions: [], dropped: 0 };
  const valid: StudySession[] = [];
  const seenIds = new Set<string>();
  let dropped = 0;

  for (const item of raw) {
    if (!isStoredSession(item) || seenIds.has(item.id)) {
      dropped += 1;
      continue;
    }
    seenIds.add(item.id);
    valid.push({
      id: item.id,
      date: item.date,
      subject: item.subject.trim(),
      minutes: item.minutes,
      confidence: item.confidence,
      createdAt: item.createdAt,
    });
  }
  return { sessions: sortSessionsNewestFirst(valid), dropped };
}

function readRaw(storage: StorageLike): { ok: true; value: string | null } | { ok: false } {
  try {
    return { ok: true, value: storage.getItem(STORAGE_KEY) };
  } catch {
    return { ok: false };
  }
}

/**
 * Loads versioned application data from localStorage.
 * Malformed envelopes, corrupt JSON, invalid records and legacy shapes are
 * handled without throwing; all valid records are preserved.
 */
export function loadAppData(storage: StorageLike | undefined = getBrowserStorage()): LoadResult {
  if (!storage) {
    return {
      data: defaultAppData(),
      recoveredFromLegacy: false,
      droppedRecords: 0,
      warning: 'Browser storage is unavailable; changes will not persist.',
    };
  }

  const read = readRaw(storage);
  if (!read.ok) {
    return {
      data: defaultAppData(),
      recoveredFromLegacy: false,
      droppedRecords: 0,
      warning: 'Browser storage is unavailable; changes will not persist.',
    };
  }
  if (read.value === null) {
    return {
      data: defaultAppData(),
      recoveredFromLegacy: false,
      droppedRecords: 0,
      warning: null,
    };
  }
  const raw = read.value;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {
      data: defaultAppData(),
      recoveredFromLegacy: false,
      droppedRecords: 0,
      warning: 'Stored data was unreadable and has been reset.',
    };
  }

  if (Array.isArray(parsed)) {
    const { sessions, dropped } = sanitizeSessions(parsed);
    return {
      data: { ...defaultAppData(), sessions },
      recoveredFromLegacy: true,
      droppedRecords: dropped,
      warning: dropped > 0
        ? `${dropped} invalid stored record${dropped === 1 ? '' : 's'} ${dropped === 1 ? 'was' : 'were'} skipped.`
        : null,
    };
  }

  if (typeof parsed !== 'object' || parsed === null) {
    return {
      data: defaultAppData(),
      recoveredFromLegacy: false,
      droppedRecords: 0,
      warning: 'Stored data was unreadable and has been reset.',
    };
  }

  const envelope = parsed as Record<string, unknown>;
  const legacy = envelope.version !== STORAGE_VERSION;
  const { sessions, dropped } = sanitizeSessions(envelope.sessions);
  const settings = sanitizeSettings(envelope.settings);

  return {
    data: {
      version: STORAGE_VERSION,
      sessions,
      settings,
    },
    recoveredFromLegacy: legacy,
    droppedRecords: dropped,
    warning: dropped > 0
      ? `${dropped} invalid stored record${dropped === 1 ? '' : 's'} ${dropped === 1 ? 'was' : 'were'} skipped.`
      : null,
  };
}

export function saveAppData(
  data: AppData,
  storage: StorageLike | undefined = getBrowserStorage(),
): { ok: true } | { ok: false; error: string } {
  if (!storage) return { ok: false, error: 'Browser storage is unavailable.' };
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify({ ...data, version: STORAGE_VERSION }));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Could not save to browser storage (it may be full or blocked).',
    };
  }
}

export function getBrowserStorage(): StorageLike | undefined {
  try {
    return typeof window !== 'undefined' ? window.localStorage : undefined;
  } catch {
    return undefined;
  }
}
