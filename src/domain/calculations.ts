import {
  daysBetweenISO,
  formatShortWeekday,
  lastSevenDates,
  previousSevenDates,
} from './dates';
import { formatHours, roundTo } from './format';
import type {
  DailyPoint,
  DashboardSummary,
  GoalProgress,
  SmartAlert,
  StudySession,
  SubjectInactivity,
  SubjectPerformance,
} from './types';

/** Exclusive threshold in days for a revision alert (2+ days without study). */
export const REVISION_ALERT_DAYS = 2;
/** Maximum number of individual subject revision alerts shown at once. */
export const MAX_REVISION_ALERTS = 3;

export function getSessionsInDates(
  sessions: readonly StudySession[],
  dates: readonly string[],
): StudySession[] {
  const allowed = new Set(dates);
  return sessions.filter((session) => allowed.has(session.date));
}

export function getLastSevenDaysSessions(
  sessions: readonly StudySession[],
  today: string,
): StudySession[] {
  return getSessionsInDates(sessions, lastSevenDates(today));
}

export function totalMinutes(sessions: readonly StudySession[]): number {
  return sessions.reduce((sum, session) => sum + session.minutes, 0);
}

export function averageConfidence(sessions: readonly StudySession[]): number | null {
  if (sessions.length === 0) return null;
  const sum = sessions.reduce((acc, session) => acc + session.confidence, 0);
  return roundTo(sum / sessions.length, 2);
}

/**
 * Aggregates sessions by subject. Confidence is the arithmetic mean of
 * confidence ratings for that subject's sessions in the supplied scope.
 * Results are sorted by minutes descending, then subject name ascending.
 */
export function calculateSubjectBreakdown(
  sessions: readonly StudySession[],
): SubjectPerformance[] {
  const groups = new Map<string, StudySession[]>();
  for (const session of sessions) {
    const key = session.subject;
    const bucket = groups.get(key);
    if (bucket) bucket.push(session);
    else groups.set(key, [session]);
  }

  const grandTotal = totalMinutes(sessions);
  const breakdown: SubjectPerformance[] = [];
  for (const [subject, items] of groups) {
    const minutes = totalMinutes(items);
    breakdown.push({
      subject,
      minutes,
      hours: roundTo(minutes / 60, 4),
      sessions: items.length,
      averageConfidence: averageConfidence(items) ?? 0,
      share: grandTotal > 0 ? minutes / grandTotal : 0,
    });
  }

  return breakdown.sort((a, b) => {
    if (b.minutes !== a.minutes) return b.minutes - a.minutes;
    return a.subject.localeCompare(b.subject);
  });
}

/** Weakest subject by average confidence; ties broken by fewer minutes, then name. */
export function identifyWeakestSubject(
  breakdown: readonly SubjectPerformance[],
): SubjectPerformance | null {
  if (breakdown.length === 0) return null;
  return [...breakdown].sort((a, b) => {
    if (a.averageConfidence !== b.averageConfidence) {
      return a.averageConfidence - b.averageConfidence;
    }
    if (a.minutes !== b.minutes) return a.minutes - b.minutes;
    return a.subject.localeCompare(b.subject);
  })[0] ?? null;
}

/** Daily study totals for the last 7 days, oldest first. */
export function calculateDailySeries(
  sessions: readonly StudySession[],
  today: string,
): DailyPoint[] {
  const dates = lastSevenDates(today);
  return dates.map((date) => {
    const daySessions = sessions.filter((session) => session.date === date);
    const minutes = totalMinutes(daySessions);
    return {
      date,
      label: formatShortWeekday(date),
      minutes,
      hours: roundTo(minutes / 60, 4),
      sessions: daySessions.length,
    };
  });
}

/**
 * Goal progress computed in whole minutes to avoid binary floating-point
 * drift (e.g. 10h goal minus 2h 45m logged = exactly 7h 15m remaining).
 */
export function calculateGoalProgress(
  completedMinutes: number,
  goalHours: number,
): GoalProgress {
  const goalMinutes = Math.round(goalHours * 60);
  const remainingMinutes = Math.max(0, goalMinutes - completedMinutes);
  const overachievedMinutes = Math.max(0, completedMinutes - goalMinutes);
  const percent = goalMinutes > 0
    ? roundTo((completedMinutes / goalMinutes) * 100, 1)
    : 100;

  return {
    goalHours,
    completedHours: roundTo(completedMinutes / 60, 4),
    remainingHours: roundTo(remainingMinutes / 60, 4),
    overachievedHours: roundTo(overachievedMinutes / 60, 4),
    percent,
    reached: completedMinutes >= goalMinutes,
  };
}

/** Consecutive days with at least one session, ending today or yesterday. */
export function calculateStreakDays(
  sessions: readonly StudySession[],
  today: string,
): number {
  const activeDays = new Set(sessions.map((session) => session.date));
  if (activeDays.size === 0) return 0;

  let cursor = activeDays.has(today) ? today : addDaysLocal(today, -1);
  if (!activeDays.has(cursor)) return 0;

  let streak = 0;
  while (activeDays.has(cursor)) {
    streak += 1;
    cursor = addDaysLocal(cursor, -1);
  }
  return streak;
}

function addDaysLocal(iso: string, delta: number): string {
  // Kept local to this module to avoid a circular import with dates.ts.
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  const date = new Date(y, m - 1, d + delta, 12);
  const yy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

/**
 * Inactivity for every subject that has at least one recorded session,
 * measured from its most recent study date to `today`.
 */
export function calculateSubjectInactivity(
  sessions: readonly StudySession[],
  today: string,
): SubjectInactivity[] {
  const lastDateBySubject = new Map<string, string>();
  for (const session of sessions) {
    const existing = lastDateBySubject.get(session.subject);
    if (!existing || session.date > existing) {
      lastDateBySubject.set(session.subject, session.date);
    }
  }

  return [...lastDateBySubject.entries()]
    .map(([subject, lastStudiedDate]) => ({
      subject,
      lastStudiedDate,
      daysSince: daysBetweenISO(lastStudiedDate, today),
    }))
    .sort((a, b) => {
      if (b.daysSince !== a.daysSince) return b.daysSince - a.daysSince;
      return a.subject.localeCompare(b.subject);
    });
}

/** Builds dynamic alerts derived only from actual records and the current goal. */
export function buildSmartAlerts(
  sessions: readonly StudySession[],
  today: string,
  goalHours: number,
): SmartAlert[] {
  const alerts: SmartAlert[] = [];
  const inactivity = calculateSubjectInactivity(sessions, today);
  const overdue = inactivity.filter((item) => item.daysSince >= REVISION_ALERT_DAYS);

  for (const item of overdue.slice(0, MAX_REVISION_ALERTS)) {
    alerts.push({
      id: `revision:${item.subject}`,
      kind: 'revision',
      tone: 'warning',
      title: 'Subject revision',
      message: `You haven't studied ${item.subject} for ${item.daysSince} day${item.daysSince === 1 ? '' : 's'}. Time to revise it!`,
    });
  }

  const minutes7d = totalMinutes(getLastSevenDaysSessions(sessions, today));
  const goal = calculateGoalProgress(minutes7d, goalHours);

  if (goal.remainingHours > 0) {
    alerts.push({
      id: 'goal:short',
      kind: 'goal',
      tone: 'info',
      title: 'Weekly goal',
      message: `You're ${formatHours(goal.remainingHours)} short of this week's target.`,
    });
  } else if (goal.overachievedHours > 0) {
    alerts.push({
      id: 'goal:exceeded',
      kind: 'goal',
      tone: 'success',
      title: 'Weekly goal exceeded',
      message: `Target smashed! You studied ${formatHours(goal.overachievedHours)} beyond this week's goal.`,
    });
  } else {
    alerts.push({
      id: 'goal:reached',
      kind: 'goal',
      tone: 'success',
      title: 'Weekly goal reached',
      message: "You've hit this week's study target exactly. Keep the momentum going!",
    });
  }

  return alerts;
}

/** Single centralized computation for every dashboard and analytics figure. */
export function calculateDashboardSummary(
  sessions: readonly StudySession[],
  today: string,
  goalHours: number,
): DashboardSummary {
  const window7d = getLastSevenDaysSessions(sessions, today);
  const previousWindow = getSessionsInDates(sessions, previousSevenDates(today));
  const minutes7d = totalMinutes(window7d);
  const previousMinutes = totalMinutes(previousWindow);
  const breakdown = calculateSubjectBreakdown(window7d);
  const todaySessions = sessions.filter((session) => session.date === today);
  const inactivity = calculateSubjectInactivity(sessions, today);

  return {
    totalMinutes7d: minutes7d,
    totalHours7d: roundTo(minutes7d / 60, 4),
    sessionCount7d: window7d.length,
    allTimeSessionCount: sessions.length,
    averageConfidence7d: averageConfidence(window7d),
    todayMinutes: totalMinutes(todaySessions),
    todaySessions: todaySessions.length,
    previous7dMinutes: previousMinutes,
    previous7dHours: roundTo(previousMinutes / 60, 4),
    mostStudiedSubject: breakdown[0] ?? null,
    weakestSubject: identifyWeakestSubject(breakdown),
    subjectBreakdown: breakdown,
    dailySeries: calculateDailySeries(sessions, today),
    goal: calculateGoalProgress(minutes7d, goalHours),
    streakDays: calculateStreakDays(sessions, today),
    alerts: buildSmartAlerts(sessions, today, goalHours),
    inactivity,
  };
}
