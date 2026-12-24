import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { AlertCircle, Check, Clock3, Save } from 'lucide-react';
import { getUniqueSubjects } from '../../domain/filtering';
import { formatMediumDate } from '../../domain/dates';
import { MAX_MINUTES, MAX_SUBJECT_LENGTH } from '../../domain/validation';
import { useAppData } from '../../state/AppDataContext';
import type { SessionFieldErrors, StudySession } from '../../domain/types';
import { Button } from '../ui/Button';

const CONFIDENCE_OPTIONS = [
  { value: 1, label: 'Very low' },
  { value: 2, label: 'Low' },
  { value: 3, label: 'Steady' },
  { value: 4, label: 'Good' },
  { value: 5, label: 'Strong' },
] as const;

interface SessionFormProps {
  initialSession?: StudySession;
  onSaved?: () => void;
  onCancel?: () => void;
  compact?: boolean;
}

export function SessionForm({ initialSession, onSaved, onCancel, compact = false }: SessionFormProps) {
  const { data, today, addSession, updateSession } = useAppData();
  const idPrefix = useId();
  const [date, setDate] = useState(initialSession?.date ?? today);
  const [subject, setSubject] = useState(initialSession?.subject ?? '');
  const [minutes, setMinutes] = useState(initialSession ? String(initialSession.minutes) : '');
  const [confidence, setConfidence] = useState(initialSession ? String(initialSession.confidence) : '3');
  const [errors, setErrors] = useState<SessionFieldErrors>({});
  const lockRef = useRef(false);

  useEffect(() => {
    if (!initialSession) setDate(today);
  }, [today, initialSession]);

  const subjectSuggestions = getUniqueSubjects(data.sessions);
  const listId = `${idPrefix}-subjects`;

  const clearError = (field: keyof SessionFieldErrors) => {
    setErrors((previous) => {
      if (!previous[field]) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Synchronous re-entrancy guard prevents accidental double submission.
    if (lockRef.current) return;
    lockRef.current = true;

    try {
      const draft = { date, subject, minutes, confidence };
      const result = initialSession
        ? updateSession(initialSession.id, draft)
        : addSession(draft);

      if (!result.ok) {
        setErrors(result.errors);
        return;
      }

      setErrors({});
      if (!initialSession) {
        setSubject('');
        setMinutes('');
        setConfidence('3');
        setDate(today);
      }
      onSaved?.();
    } finally {
      lockRef.current = false;
    }
  };

  const hasErrors = Object.keys(errors).length > 0;

  return (
    <form onSubmit={handleSubmit} noValidate className={compact ? 'space-y-4' : 'space-y-5'}>
      {hasErrors && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/60 dark:text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {errors.duplicate ?? 'Please fix the highlighted fields before saving.'}
          </span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${idPrefix}-date`} className="label">
            Date studied
          </label>
          <input
            id={`${idPrefix}-date`}
            name="date"
            type="date"
            max={today}
            value={date}
            onChange={(event) => {
              setDate(event.target.value);
              clearError('date');
              clearError('duplicate');
            }}
            aria-invalid={Boolean(errors.date)}
            aria-describedby={errors.date ? `${idPrefix}-date-error` : undefined}
            className={`input ${errors.date ? 'input-error' : ''}`}
            required
          />
          {errors.date && (
            <p id={`${idPrefix}-date-error`} className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
              {errors.date}
            </p>
          )}
        </div>

        <div>
          <label htmlFor={`${idPrefix}-subject`} className="label">
            Subject
          </label>
          <input
            id={`${idPrefix}-subject`}
            name="subject"
            type="text"
            list={subjectSuggestions.length > 0 ? listId : undefined}
            maxLength={MAX_SUBJECT_LENGTH}
            placeholder="e.g. Mathematics"
            value={subject}
            onChange={(event) => {
              setSubject(event.target.value);
              clearError('subject');
              clearError('duplicate');
            }}
            aria-invalid={Boolean(errors.subject)}
            aria-describedby={errors.subject ? `${idPrefix}-subject-error` : undefined}
            className={`input ${errors.subject ? 'input-error' : ''}`}
            required
          />
          {subjectSuggestions.length > 0 && (
            <datalist id={listId}>
              {subjectSuggestions.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
          )}
          {errors.subject && (
            <p id={`${idPrefix}-subject-error`} className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
              {errors.subject}
            </p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor={`${idPrefix}-minutes`} className="label">
          Minutes studied
        </label>
        <div className="relative">
          <Clock3
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id={`${idPrefix}-minutes`}
            name="minutes"
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_MINUTES}
            step={1}
            placeholder="e.g. 45"
            value={minutes}
            onChange={(event) => {
              setMinutes(event.target.value);
              clearError('minutes');
              clearError('duplicate');
            }}
            aria-invalid={Boolean(errors.minutes)}
            aria-describedby={errors.minutes ? `${idPrefix}-minutes-error` : undefined}
            className={`input pl-10 ${errors.minutes ? 'input-error' : ''}`}
            required
          />
        </div>
        {errors.minutes && (
          <p id={`${idPrefix}-minutes-error`} className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
            {errors.minutes}
          </p>
        )}
      </div>

      <fieldset>
        <legend className="label">Confidence rating (1–5)</legend>
        <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
          {CONFIDENCE_OPTIONS.map((option) => {
            const selected = confidence === String(option.value);
            return (
              <label
                key={option.value}
                className={`relative flex cursor-pointer flex-col items-center justify-center rounded-xl border px-1 py-2.5 text-center transition focus-within:ring-2 focus-within:ring-brand-500 focus-within:ring-offset-1 dark:focus-within:ring-offset-surface-dark ${
                  selected
                    ? 'border-brand-500 bg-brand-50 text-brand-700 ring-1 ring-brand-500 dark:border-brand-400 dark:bg-brand-500/15 dark:text-brand-200'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-900/50 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <input
                  type="radio"
                  name={`${idPrefix}-confidence`}
                  value={option.value}
                  checked={selected}
                  onChange={() => {
                    setConfidence(String(option.value));
                    clearError('confidence');
                    clearError('duplicate');
                  }}
                  className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
                />
                <span className="flex h-6 w-6 items-center justify-center rounded-full text-sm font-bold">
                  {selected ? <Check className="h-4 w-4" aria-hidden="true" /> : option.value}
                </span>
                <span className="mt-1 text-[10px] font-medium leading-tight sm:text-[11px]">
                  {option.label}
                </span>
              </label>
            );
          })}
        </div>
        {errors.confidence && (
          <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
            {errors.confidence}
          </p>
        )}
      </fieldset>

      {!initialSession && (
        <p className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
          Recording <span className="font-semibold text-slate-700 dark:text-slate-200">{formatMediumDate(date || today)}</span>.
          Today is {formatMediumDate(today)} — future dates cannot be logged.
        </p>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
        {onCancel && (
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" icon={<Save className="h-4 w-4" />}>
          {initialSession ? 'Save changes' : 'Save study session'}
        </Button>
      </div>
    </form>
  );
}
