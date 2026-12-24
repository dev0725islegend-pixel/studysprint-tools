import type { StudySession } from '../domain/types';

/** Creates a deterministic stored session for tests. */
export function makeSession(
  overrides: Partial<StudySession> & Pick<StudySession, 'id' | 'date'>,
): StudySession {
  const { id, date, subject = 'Mathematics', minutes = 60, confidence = 4, createdAt = 1_700_000_000_000 } = overrides;
  return { id, date, subject, minutes, confidence, createdAt };
}

/** Fixed local "today" used by all deterministic calculation tests. */
export const TODAY = '2026-04-15';
