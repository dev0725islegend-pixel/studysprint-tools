import { compareISO, parseISODate, todayISO } from './dates';
import type { SessionDraft, SessionFieldErrors, StudySession, ValidationResult } from './types';

export const MAX_SUBJECT_LENGTH = 60;
export const MAX_MINUTES = 1440; // At most one full day of study in a single session
export const MIN_CONFIDENCE = 1;
export const MAX_CONFIDENCE = 5;

export interface ValidationOptions {
  /** Local date representing "today"; injected for deterministic tests. */
  today?: string;
  /** Existing sessions used to prevent accidental exact duplicate submissions. */
  existing?: readonly StudySession[];
  /** Identifier of the session being edited (excluded from duplicate detection). */
  excludeId?: string;
}

function hasControlCharacters(text: string): boolean {
  for (const char of text) {
    const code = char.charCodeAt(0);
    if (code < 32 || code === 127) return true;
  }
  return false;
}

export function isSameDraft(a: SessionDraft, b: SessionDraft): boolean {
  return (
    a.date === b.date &&
    a.subject.toLowerCase() === b.subject.toLowerCase() &&
    a.minutes === b.minutes &&
    a.confidence === b.confidence
  );
}

/** Normalizes and validates a raw session form input. */
export function validateSessionInput(
  raw: {
    date?: unknown;
    subject?: unknown;
    minutes?: unknown;
    confidence?: unknown;
  },
  options: ValidationOptions = {},
): ValidationResult {
  const today = options.today ?? todayISO();
  const errors: SessionFieldErrors = {};

  const rawSubject = typeof raw.subject === 'string' ? raw.subject.trim() : '';
  const rawDate = typeof raw.date === 'string' ? raw.date.trim() : '';
  const rawMinutes = typeof raw.minutes === 'string' || typeof raw.minutes === 'number'
    ? String(raw.minutes).trim()
    : '';
  const rawConfidence = typeof raw.confidence === 'string' || typeof raw.confidence === 'number'
    ? String(raw.confidence).trim()
    : '';

  if (!rawSubject) {
    errors.subject = 'Please enter a subject.';
  } else if (rawSubject.length > MAX_SUBJECT_LENGTH) {
    errors.subject = `Subject must be ${MAX_SUBJECT_LENGTH} characters or fewer.`;
  } else if (hasControlCharacters(rawSubject)) {
    errors.subject = 'Subject contains invalid characters.';
  }

  if (!rawDate) {
    errors.date = 'Please choose a date.';
  } else if (!parseISODate(rawDate)) {
    errors.date = 'Enter a valid calendar date (YYYY-MM-DD).';
  } else if (compareISO(rawDate, today) > 0) {
    errors.date = 'Future dates are not allowed.';
  }

  if (!rawMinutes) {
    errors.minutes = 'Please enter minutes studied.';
  } else if (!/^\d+$/.test(rawMinutes)) {
    errors.minutes = 'Minutes must be a positive whole number.';
  } else {
    const minutes = Number(rawMinutes);
    if (!Number.isSafeInteger(minutes) || minutes <= 0) {
      errors.minutes = 'Minutes must be greater than zero.';
    } else if (minutes > MAX_MINUTES) {
      errors.minutes = `A single session cannot exceed ${MAX_MINUTES} minutes.`;
    }
  }

  if (!rawConfidence) {
    errors.confidence = 'Please choose a confidence rating from 1 to 5.';
  } else if (!/^[1-5]$/.test(rawConfidence)) {
    errors.confidence = 'Confidence must be a whole number from 1 to 5.';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  const value: SessionDraft = {
    date: rawDate,
    subject: rawSubject,
    minutes: Number(rawMinutes),
    confidence: Number(rawConfidence),
  };

  const duplicate = (options.existing ?? []).find(
    (session) => session.id !== options.excludeId && isSameDraft(session, value),
  );
  if (duplicate) {
    return {
      ok: false,
      errors: {
        duplicate: 'This exact session already exists. Edit or delete it instead.',
      },
    };
  }

  return { ok: true, value };
}

/** Validates a stored record without applying duplicate checks. */
export function isStoredSession(value: unknown): value is StudySession {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === 'string' &&
    record.id.length > 0 &&
    typeof record.date === 'string' &&
    parseISODate(record.date) !== null &&
    typeof record.subject === 'string' &&
    record.subject.trim().length > 0 &&
    record.subject.length <= MAX_SUBJECT_LENGTH &&
    typeof record.minutes === 'number' &&
    Number.isSafeInteger(record.minutes) &&
    record.minutes > 0 &&
    record.minutes <= MAX_MINUTES &&
    typeof record.confidence === 'number' &&
    Number.isInteger(record.confidence) &&
    record.confidence >= MIN_CONFIDENCE &&
    record.confidence <= MAX_CONFIDENCE &&
    typeof record.createdAt === 'number' &&
    Number.isFinite(record.createdAt)
  );
}
