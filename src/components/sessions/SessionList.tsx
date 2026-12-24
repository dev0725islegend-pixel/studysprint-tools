import { Calendar, Clock3, Pencil, Star, Trash2 } from 'lucide-react';
import { formatCompactDate, formatLongDate } from '../../domain/dates';
import { formatHours } from '../../domain/format';
import type { StudySession } from '../../domain/types';
import { Badge } from '../ui/Badge';

interface SessionListProps {
  sessions: readonly StudySession[];
  onEdit: (session: StudySession) => void;
  onDelete: (session: StudySession) => void;
}

function ConfidenceDisplay({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-1.5" aria-label={`Confidence ${value} out of 5`}>
      <span className="flex items-center gap-0.5" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((step) => (
          <Star
            key={step}
            className={`h-3 w-3 ${
              step <= value
                ? 'fill-amber-400 text-amber-400'
                : 'text-slate-300 dark:text-slate-600'
            }`}
          />
        ))}
      </span>
      <span className="text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300">
        {value}/5
      </span>
    </span>
  );
}

export function SessionList({ sessions, onEdit, onDelete }: SessionListProps) {
  return (
    <ul className="divide-y divide-slate-100 dark:divide-slate-700/60" aria-label="Study sessions">
      {sessions.map((session) => (
        <li
          key={session.id}
          className="group flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-slate-50/80 sm:flex-row sm:items-center sm:justify-between sm:px-5 dark:hover:bg-slate-800/40"
        >
          <div className="flex min-w-0 items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
              <Calendar className="h-[18px] w-[18px]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="truncate font-semibold text-slate-900 dark:text-white">
                  {session.subject}
                </p>
                <Badge tone="brand">
                  <Clock3 className="h-3 w-3" aria-hidden="true" />
                  {session.minutes} min
                </Badge>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                <span className="sm:hidden">{formatCompactDate(session.date)}</span>
                <span className="hidden sm:inline">{formatLongDate(session.date)}</span>
                <span className="mx-1.5">·</span>
                {formatHours(session.minutes / 60)}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pl-[52px] sm:justify-end sm:pl-0">
            <ConfidenceDisplay value={session.confidence} />
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onEdit(session)}
                aria-label={`Edit ${session.subject} session on ${session.date}`}
                title="Edit session"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-500/15 dark:hover:text-brand-300"
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(session)}
                aria-label={`Delete ${session.subject} session on ${session.date}`}
                title="Delete session"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-300"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
