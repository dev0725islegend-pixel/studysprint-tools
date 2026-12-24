import { describe, expect, it } from 'vitest';
import {
  REVISION_ALERT_DAYS,
  buildSmartAlerts,
  calculateDailySeries,
  calculateDashboardSummary,
  calculateGoalProgress,
  calculateStreakDays,
  calculateSubjectBreakdown,
  calculateSubjectInactivity,
  getLastSevenDaysSessions,
  identifyWeakestSubject,
  totalMinutes,
} from './calculations';
import { makeSession, TODAY } from '../test/fixtures';
import type { StudySession } from './types';

describe('seven-day window and aggregation', () => {
  it('includes today and six preceding days, excluding earlier and future records', () => {
    const sessions = [
      makeSession({ id: 'outside-old', date: '2026-04-08', minutes: 300 }),
      makeSession({ id: 'edge-old', date: '2026-04-09', minutes: 60 }),
      makeSession({ id: 'today', date: TODAY, minutes: 30 }),
      makeSession({ id: 'future', date: '2026-04-16', minutes: 999 }),
    ];
    const window = getLastSevenDaysSessions(sessions, TODAY);
    expect(window.map((s) => s.id).sort()).toEqual(['edge-old', 'today']);
    expect(totalMinutes(window)).toBe(90);
  });

  it('combines multiple sessions on the same day and for the same subject', () => {
    const sessions = [
      makeSession({ id: '1', date: TODAY, subject: 'Mathematics', minutes: 25, confidence: 3 }),
      makeSession({ id: '2', date: TODAY, subject: 'Mathematics', minutes: 35, confidence: 5 }),
      makeSession({ id: '3', date: '2026-04-14', subject: 'Physics', minutes: 60, confidence: 2 }),
    ];
    const summary = calculateDashboardSummary(sessions, TODAY, 10);
    expect(summary.totalMinutes7d).toBe(120);
    expect(summary.totalHours7d).toBe(2);
    expect(summary.sessionCount7d).toBe(3);
    expect(summary.todayMinutes).toBe(60);
    expect(summary.todaySessions).toBe(2);
    const math = summary.subjectBreakdown.find((s) => s.subject === 'Mathematics');
    expect(math?.minutes).toBe(60);
    expect(math?.sessions).toBe(2);
    expect(math?.averageConfidence).toBe(4);
    expect(math?.share).toBe(0.5);
  });

  it('produces exactly seven chronological daily points', () => {
    const series = calculateDailySeries([], TODAY);
    expect(series).toHaveLength(7);
    expect(series[0]?.date).toBe('2026-04-09');
    expect(series[6]?.date).toBe(TODAY);
    expect(series[6]?.label).toBe('Wed');
    expect(series.every((point) => point.minutes === 0 && point.hours === 0)).toBe(true);
  });

  it('handles an empty dataset without fabricated figures', () => {
    const summary = calculateDashboardSummary([], TODAY, 10);
    expect(summary.totalMinutes7d).toBe(0);
    expect(summary.totalHours7d).toBe(0);
    expect(summary.sessionCount7d).toBe(0);
    expect(summary.averageConfidence7d).toBeNull();
    expect(summary.weakestSubject).toBeNull();
    expect(summary.mostStudiedSubject).toBeNull();
    expect(summary.subjectBreakdown).toEqual([]);
    expect(summary.streakDays).toBe(0);
    expect(summary.goal.remainingHours).toBe(10);
    expect(summary.alerts.map((a) => a.kind)).toEqual(['goal']);
  });

  it('identifies weakest subject by average confidence with deterministic tie-breaks', () => {
    const sessions: StudySession[] = [
      makeSession({ id: '1', date: TODAY, subject: 'Chemistry', minutes: 90, confidence: 2 }),
      makeSession({ id: '2', date: '2026-04-14', subject: 'Chemistry', minutes: 90, confidence: 4 }), // avg 3
      makeSession({ id: '3', date: '2026-04-13', subject: 'Physics', minutes: 30, confidence: 2 }), // avg 2 -> weakest
      makeSession({ id: '4', date: '2026-04-12', subject: 'Biology', minutes: 120, confidence: 5 }),
    ];
    const breakdown = calculateSubjectBreakdown(sessions);
    expect(identifyWeakestSubject(breakdown)?.subject).toBe('Physics');
    expect(calculateDashboardSummary(sessions, TODAY, 10).weakestSubject?.averageConfidence).toBe(2);
  });

  it('breaks confidence ties by fewer minutes then alphabetically', () => {
    const tie = calculateSubjectBreakdown([
      makeSession({ id: '1', date: TODAY, subject: 'Zoology', minutes: 90, confidence: 3 }),
      makeSession({ id: '2', date: TODAY, subject: 'Algebra', minutes: 30, confidence: 3 }),
    ]);
    expect(identifyWeakestSubject(tie)?.subject).toBe('Algebra');
  });

  it('computes average confidence across all seven-day sessions', () => {
    const sessions = [
      makeSession({ id: '1', date: TODAY, confidence: 1 }),
      makeSession({ id: '2', date: '2026-04-14', confidence: 3 }),
      makeSession({ id: '3', date: '2026-04-13', confidence: 5 }),
    ];
    expect(calculateDashboardSummary(sessions, TODAY, 10).averageConfidence7d).toBe(3);
  });
});

describe('weekly goal progress', () => {
  it('reports accurate partial, fractional remaining hours', () => {
    // 10h goal - (60 + 35 + 70) min = 7h 15m remaining
    const goal = calculateGoalProgress(165, 10);
    expect(goal.remainingHours).toBe(7.25);
    expect(goal.overachievedHours).toBe(0);
    expect(goal.reached).toBe(false);
    expect(goal.percent).toBe(27.5);
  });

  it('handles exact goal completion', () => {
    const goal = calculateGoalProgress(600, 10);
    expect(goal.remainingHours).toBe(0);
    expect(goal.overachievedHours).toBe(0);
    expect(goal.reached).toBe(true);
    expect(goal.percent).toBe(100);
  });

  it('handles overachievement', () => {
    const goal = calculateGoalProgress(750, 10);
    expect(goal.remainingHours).toBe(0);
    expect(goal.overachievedHours).toBe(2.5);
    expect(goal.reached).toBe(true);
    expect(goal.percent).toBe(125);
  });

  it('handles a zero weekly goal', () => {
    const goal = calculateGoalProgress(0, 0);
    expect(goal.remainingHours).toBe(0);
    expect(goal.reached).toBe(true);
    expect(goal.percent).toBe(100);
  });
});

describe('streaks and inactivity', () => {
  it('counts consecutive days ending today or yesterday', () => {
    const sessions = [
      makeSession({ id: '1', date: TODAY }),
      makeSession({ id: '2', date: '2026-04-14' }),
      makeSession({ id: '3', date: '2026-04-13' }),
      makeSession({ id: '4', date: '2026-04-10' }),
    ];
    expect(calculateStreakDays(sessions, TODAY)).toBe(3);
    expect(calculateStreakDays(sessions.slice(1), TODAY)).toBe(2); // yesterday-anchored
    expect(calculateStreakDays([makeSession({ id: 'x', date: '2026-04-01' })], TODAY)).toBe(0);
  });

  it('computes inactivity from the most recent date per subject', () => {
    const sessions = [
      makeSession({ id: '1', date: '2026-04-10', subject: 'Science' }),
      makeSession({ id: '2', date: '2026-04-12', subject: 'Science' }),
      makeSession({ id: '3', date: TODAY, subject: 'Math' }),
    ];
    expect(calculateSubjectInactivity(sessions, TODAY)).toEqual([
      { subject: 'Science', lastStudiedDate: '2026-04-12', daysSince: 3 },
      { subject: 'Math', lastStudiedDate: TODAY, daysSince: 0 },
    ]);
  });
});

describe('smart alerts', () => {
  it('shows subject revision alerts based on actual dates and updates after new study', () => {
    const sessions = [
      makeSession({ id: '1', date: '2026-04-12', subject: 'Science', minutes: 40 }),
      makeSession({ id: '2', date: TODAY, subject: 'Math', minutes: 60 }),
    ];
    const alerts = buildSmartAlerts(sessions, TODAY, 10);
    const revision = alerts.find((a) => a.kind === 'revision');
    expect(revision?.message).toBe("You haven't studied Science for 3 days. Time to revise it!");

    const afterRevision = buildSmartAlerts(
      [...sessions, makeSession({ id: '3', date: TODAY, subject: 'Science', minutes: 30 })],
      TODAY,
      10,
    );
    expect(afterRevision.some((a) => a.kind === 'revision')).toBe(false);
  });

  it('does not fabricate revision alerts for subjects with no history', () => {
    expect(buildSmartAlerts([], TODAY, 10)).toEqual([
      expect.objectContaining({
        id: 'goal:short',
        message: "You're 10h short of this week's target.",
      }),
    ]);
  });

  it('respects the revision threshold for recently studied subjects', () => {
    const sessions = [
      makeSession({ id: '1', date: '2026-04-14', subject: 'Art' }), // 1 day ago
      makeSession({ id: '2', date: '2026-04-13', subject: 'History' }), // 2 days ago
    ];
    const alerts = buildSmartAlerts(sessions, TODAY, 10);
    expect(alerts.some((a) => a.message.includes('Art'))).toBe(false);
    expect(alerts.some((a) => a.message.includes(`History for ${REVISION_ALERT_DAYS} days`))).toBe(true);
  });

  it('reports partial, reached and exceeded weekly goal accurately', () => {
    const partial = buildSmartAlerts([makeSession({ id: '1', date: TODAY, minutes: 165 })], TODAY, 10);
    expect(partial.find((a) => a.kind === 'goal')?.message).toBe("You're 7h 15m short of this week's target.");

    const reached = buildSmartAlerts([makeSession({ id: '1', date: TODAY, minutes: 600 })], TODAY, 10);
    expect(reached.find((a) => a.kind === 'goal')?.tone).toBe('success');
    expect(reached.find((a) => a.kind === 'goal')?.id).toBe('goal:reached');

    const exceeded = buildSmartAlerts([makeSession({ id: '1', date: TODAY, minutes: 690 })], TODAY, 10);
    expect(exceeded.find((a) => a.kind === 'goal')?.message).toContain('1h 30m beyond');
  });
});
