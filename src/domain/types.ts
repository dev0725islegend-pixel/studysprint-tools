export interface StudySession {
  /** Stable unique identifier. */
  id: string;
  /** Local calendar date in YYYY-MM-DD format (no timezone / UTC conversion). */
  date: string;
  /** Trimmed subject name. */
  subject: string;
  /** Positive integer number of minutes studied. */
  minutes: number;
  /** Confidence rating from 1 to 5. */
  confidence: number;
  /** Creation timestamp (epoch ms) used for deterministic newest-first ordering. */
  createdAt: number;
}

export type SessionDraft = Pick<StudySession, 'date' | 'subject' | 'minutes' | 'confidence'>;

/** Raw form values before validation and normalization. */
export interface RawSessionInput {
  date: string;
  subject: string;
  minutes: string;
  confidence: string;
}

export type Theme = 'light' | 'dark';

export interface AppSettings {
  /** Weekly study target in hours (positive finite number, max 200). */
  weeklyGoalHours: number;
  theme: Theme;
}

export interface AppData {
  version: 2;
  sessions: StudySession[];
  settings: AppSettings;
}

export interface SessionFieldErrors {
  date?: string;
  subject?: string;
  minutes?: string;
  confidence?: string;
  duplicate?: string;
}

export type ValidationResult =
  | { ok: true; value: SessionDraft }
  | { ok: false; errors: SessionFieldErrors };

export type FilterState = {
  query: string;
  subject: string;
  dateFrom: string;
  dateTo: string;
};

export interface SubjectPerformance {
  subject: string;
  minutes: number;
  hours: number;
  sessions: number;
  /** Arithmetic mean of recorded confidence ratings for this subject. */
  averageConfidence: number;
  /** Share of total minutes in the reporting window (0..1). */
  share: number;
}

export interface DailyPoint {
  date: string;
  label: string;
  minutes: number;
  hours: number;
  sessions: number;
}

export interface GoalProgress {
  goalHours: number;
  completedHours: number;
  remainingHours: number;
  overachievedHours: number;
  /** Percentage of the goal completed (may exceed 100). */
  percent: number;
  reached: boolean;
}

export interface SubjectInactivity {
  subject: string;
  lastStudiedDate: string;
  daysSince: number;
}

export type AlertTone = 'warning' | 'success' | 'info';

export interface SmartAlert {
  id: string;
  kind: 'revision' | 'goal';
  tone: AlertTone;
  title: string;
  message: string;
}

export interface DashboardSummary {
  totalMinutes7d: number;
  totalHours7d: number;
  sessionCount7d: number;
  allTimeSessionCount: number;
  averageConfidence7d: number | null;
  todayMinutes: number;
  todaySessions: number;
  previous7dMinutes: number;
  previous7dHours: number;
  mostStudiedSubject: SubjectPerformance | null;
  weakestSubject: SubjectPerformance | null;
  subjectBreakdown: SubjectPerformance[];
  dailySeries: DailyPoint[];
  goal: GoalProgress;
  streakDays: number;
  alerts: SmartAlert[];
  inactivity: SubjectInactivity[];
}
