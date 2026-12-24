import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { calculateDashboardSummary } from '../domain/calculations';
import { todayISO } from '../domain/dates';
import { createDemoSessions } from '../domain/demo';
import { sanitizeWeeklyGoal, sortSessionsNewestFirst, createSessionId, loadAppData, saveAppData } from '../domain/storage';
import type { AppData, DashboardSummary, RawSessionInput, StudySession, Theme, ValidationResult } from '../domain/types';
import { validateSessionInput } from '../domain/validation';

export type ToastTone = 'success' | 'error' | 'info';
export interface ToastMessage {
  id: number;
  message: string;
  tone: ToastTone;
}

interface AppDataContextValue {
  data: AppData;
  today: string;
  summary: DashboardSummary;
  warning: string | null;
  dismissWarning: () => void;
  addSession: (draft: RawSessionInput) => ValidationResult;
  updateSession: (id: string, draft: RawSessionInput) => ValidationResult;
  deleteSession: (id: string) => void;
  setWeeklyGoal: (hours: number) => boolean;
  setTheme: (theme: Theme) => void;
  loadDemoData: () => void;
  clearAllData: () => void;
  toast: ToastMessage | null;
  notify: (message: string, tone?: ToastTone) => void;
  dismissToast: () => void;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(() => loadAppData());
  const [data, setData] = useState<AppData>(initial.data);
  const [warning, setWarning] = useState<string | null>(initial.warning);
  const [today, setToday] = useState(() => todayISO());
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastCounter = useRef(0);
  const storageWarningShown = useRef(false);

  // Keep the local calendar date fresh (including across midnight and tab wake-ups).
  useEffect(() => {
    const refreshDate = () => setToday(todayISO());
    const onVisibility = () => {
      if (document.visibilityState === 'visible') refreshDate();
    };
    window.addEventListener('focus', refreshDate);
    document.addEventListener('visibilitychange', onVisibility);
    const interval = window.setInterval(refreshDate, 60_000);
    return () => {
      window.removeEventListener('focus', refreshDate);
      document.removeEventListener('visibilitychange', onVisibility);
      window.clearInterval(interval);
    };
  }, []);

  // Persist every state change (including initial sanitization).
  useEffect(() => {
    const result = saveAppData(data);
    if (!result.ok && !storageWarningShown.current) {
      storageWarningShown.current = true;
      setWarning(result.error);
    }
  }, [data]);

  // Apply theme class to <html>.
  useEffect(() => {
    document.documentElement.classList.toggle('dark', data.settings.theme === 'dark');
  }, [data.settings.theme]);

  // Auto-dismiss transient toast notifications.
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const notify = useCallback((message: string, tone: ToastTone = 'success') => {
    toastCounter.current += 1;
    setToast({ id: toastCounter.current, message, tone });
  }, []);

  const addSession = useCallback(
    (draft: RawSessionInput): ValidationResult => {
      const validation = validateSessionInput(draft, { today, existing: data.sessions });
      if (!validation.ok) return validation;
      const session: StudySession = {
        ...validation.value,
        id: createSessionId(),
        createdAt: Date.now(),
      };
      setData((previous) => ({
        ...previous,
        sessions: sortSessionsNewestFirst([session, ...previous.sessions]),
      }));
      notify(`Logged ${session.minutes} min of ${session.subject}.`);
      return validation;
    },
    [data.sessions, today, notify],
  );

  const updateSession = useCallback(
    (id: string, draft: RawSessionInput): ValidationResult => {
      const existing = data.sessions.find((session) => session.id === id);
      if (!existing) {
        return {
          ok: false,
          errors: { duplicate: 'This session no longer exists.' },
        };
      }
      const validation = validateSessionInput(draft, {
        today,
        existing: data.sessions,
        excludeId: id,
      });
      if (!validation.ok) return validation;
      setData((previous) => ({
        ...previous,
        sessions: sortSessionsNewestFirst(
          previous.sessions.map((session) =>
            session.id === id
              ? { ...session, ...validation.value, createdAt: Date.now() }
              : session,
          ),
        ),
      }));
      notify(`Updated ${validation.value.subject} session.`);
      return validation;
    },
    [data.sessions, today, notify],
  );

  const deleteSession = useCallback(
    (id: string) => {
      const target = data.sessions.find((session) => session.id === id);
      setData((previous) => ({
        ...previous,
        sessions: previous.sessions.filter((session) => session.id !== id),
      }));
      if (target) notify(`Deleted ${target.subject} session (${target.minutes} min).`, 'info');
    },
    [data.sessions, notify],
  );

  const setWeeklyGoal = useCallback(
    (hours: number): boolean => {
      const sanitized = sanitizeWeeklyGoal(hours);
      if (sanitized === null) return false;
      setData((previous) => ({
        ...previous,
        settings: { ...previous.settings, weeklyGoalHours: sanitized },
      }));
      notify(`Weekly goal set to ${sanitized}h.`);
      return true;
    },
    [notify],
  );

  const setTheme = useCallback((theme: Theme) => {
    setData((previous) => ({
      ...previous,
      settings: { ...previous.settings, theme },
    }));
  }, []);

  const loadDemoData = useCallback(() => {
    const demo = createDemoSessions(today);
    setData((previous) => ({
      ...previous,
      sessions: sortSessionsNewestFirst([...previous.sessions, ...demo]),
    }));
    notify('Loaded 15 fictional demo sessions.', 'info');
  }, [today, notify]);

  const clearAllData = useCallback(() => {
    setData((previous) => ({ ...previous, sessions: [] }));
    notify('All study sessions were removed.', 'info');
  }, [notify]);

  const summary = useMemo(
    () => calculateDashboardSummary(data.sessions, today, data.settings.weeklyGoalHours),
    [data.sessions, today, data.settings.weeklyGoalHours],
  );

  const value = useMemo<AppDataContextValue>(
    () => ({
      data,
      today,
      summary,
      warning,
      dismissWarning: () => setWarning(null),
      addSession,
      updateSession,
      deleteSession,
      setWeeklyGoal,
      setTheme,
      loadDemoData,
      clearAllData,
      toast,
      notify,
      dismissToast: () => setToast(null),
    }),
    [
      data,
      today,
      summary,
      warning,
      addSession,
      updateSession,
      deleteSession,
      setWeeklyGoal,
      setTheme,
      loadDemoData,
      clearAllData,
      toast,
      notify,
    ],
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppDataContextValue {
  const context = useContext(AppDataContext);
  if (!context) throw new Error('useAppData must be used within an AppDataProvider');
  return context;
}
