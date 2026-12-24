import { addDaysISO } from './dates';
import { createSessionId } from './storage';
import type { StudySession } from './types';

interface DemoSpec {
  subject: string;
  minutes: number;
  confidence: number;
}

/**
 * Fictional sample records used ONLY when a user explicitly chooses
 * "Load demo data". Deterministic relative to `today`; never mixed into
 * real records automatically.
 */
const DEMO_PLAN: ReadonlyArray<{ daysAgo: number; entries: DemoSpec[] }> = [
  { daysAgo: 0, entries: [{ subject: 'Mathematics', minutes: 65, confidence: 4 }] },
  {
    daysAgo: 1,
    entries: [
      { subject: 'Biology', minutes: 45, confidence: 5 },
      { subject: 'English', minutes: 30, confidence: 4 },
    ],
  },
  { daysAgo: 2, entries: [{ subject: 'Mathematics', minutes: 90, confidence: 4 }] },
  {
    daysAgo: 3,
    entries: [
      { subject: 'Chemistry', minutes: 55, confidence: 2 },
      { subject: 'Physics', minutes: 40, confidence: 2 },
    ],
  },
  { daysAgo: 4, entries: [{ subject: 'English', minutes: 35, confidence: 4 }] },
  {
    daysAgo: 5,
    entries: [
      { subject: 'Mathematics', minutes: 80, confidence: 5 },
      { subject: 'Biology', minutes: 25, confidence: 4 },
    ],
  },
  { daysAgo: 6, entries: [{ subject: 'Physics', minutes: 60, confidence: 3 }] },
  { daysAgo: 8, entries: [{ subject: 'Chemistry', minutes: 70, confidence: 2 }] },
  { daysAgo: 9, entries: [{ subject: 'Mathematics', minutes: 45, confidence: 3 }] },
  { daysAgo: 11, entries: [{ subject: 'Biology', minutes: 50, confidence: 4 }] },
  { daysAgo: 12, entries: [{ subject: 'Physics', minutes: 35, confidence: 2 }] },
  { daysAgo: 14, entries: [{ subject: 'English', minutes: 40, confidence: 5 }] },
  { daysAgo: 16, entries: [{ subject: 'Chemistry', minutes: 60, confidence: 3 }] },
];

export function createDemoSessions(today: string, now = Date.now()): StudySession[] {
  const sessions: StudySession[] = [];
  let counter = 0;
  for (const day of DEMO_PLAN) {
    const date = addDaysISO(today, -day.daysAgo);
    for (const entry of day.entries) {
      counter += 1;
      sessions.push({
        id: createSessionId(),
        date,
        subject: entry.subject,
        minutes: entry.minutes,
        confidence: entry.confidence,
        createdAt: now - day.daysAgo * 86_400_000 - counter * 1000,
      });
    }
  }
  return sessions;
}
