import { useMemo, useState } from 'react';
import { CalendarClock, FilterX, Search, Sparkles, Trash2 } from 'lucide-react';
import { PageIntro } from '../components/layout/AppShell';
import { SessionForm } from '../components/sessions/SessionForm';
import { SessionList } from '../components/sessions/SessionList';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { formatHours } from '../domain/format';
import { EMPTY_FILTERS, filterSessions, getUniqueSubjects, hasActiveFilters } from '../domain/filtering';
import { useAppData } from '../state/AppDataContext';
import type { FilterState, StudySession } from '../domain/types';

// Local helper so the view does not need to import calculations for a trivial sum.
function sumMinutes(sessions: readonly StudySession[]): number {
  return sessions.reduce((acc, session) => acc + session.minutes, 0);
}

export function HistoryView({ navigate }: { navigate: (route: 'add') => void }) {
  const { data, today, deleteSession, loadDemoData } = useAppData();
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [editing, setEditing] = useState<StudySession | null>(null);
  const [deleting, setDeleting] = useState<StudySession | null>(null);

  const subjects = useMemo(() => getUniqueSubjects(data.sessions), [data.sessions]);
  const results = useMemo(() => filterSessions(data.sessions, filters), [data.sessions, filters]);
  const active = hasActiveFilters(filters);
  const rangeInvalid = Boolean(filters.dateFrom && filters.dateTo && filters.dateFrom > filters.dateTo);

  const updateFilter = (key: keyof FilterState, value: string) => {
    setFilters((previous) => ({ ...previous, [key]: value }));
  };

  const confirmDelete = () => {
    if (deleting) deleteSession(deleting.id);
    setDeleting(null);
  };

  return (
    <>
      <PageIntro
        eyebrow="Your records"
        title="Study history"
        description="Search, filter, correct or remove sessions. Every change recalculates the whole dashboard instantly."
      />

      <Card padded={false} className="overflow-hidden">
        {/* Filter toolbar */}
        <div className="border-b border-slate-100 p-4 sm:p-5 dark:border-slate-700/60">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,0.9fr)_minmax(0,0.9fr)_auto]">
            <div className="relative sm:col-span-2 lg:col-span-1">
              <label htmlFor="history-search" className="sr-only">
                Search by subject
              </label>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="history-search"
                type="search"
                value={filters.query}
                onChange={(event) => updateFilter('query', event.target.value)}
                placeholder="Search subject…"
                className="input pl-9"
              />
            </div>

            <div>
              <label htmlFor="history-subject" className="sr-only">
                Filter by subject
              </label>
              <select
                id="history-subject"
                value={filters.subject}
                onChange={(event) => updateFilter('subject', event.target.value)}
                className="input"
              >
                <option value="">All subjects</option>
                {subjects.map((subject) => (
                  <option key={subject} value={subject}>
                    {subject}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="history-from" className="sr-only">
                From date
              </label>
              <input
                id="history-from"
                type="date"
                max={today}
                value={filters.dateFrom}
                onChange={(event) => updateFilter('dateFrom', event.target.value)}
                className="input"
                aria-label="From date"
              />
            </div>

            <div>
              <label htmlFor="history-to" className="sr-only">
                To date
              </label>
              <input
                id="history-to"
                type="date"
                max={today}
                value={filters.dateTo}
                onChange={(event) => updateFilter('dateTo', event.target.value)}
                className="input"
                aria-label="To date"
              />
            </div>

            <Button
              variant="secondary"
              icon={<FilterX className="h-4 w-4" />}
              onClick={() => setFilters(EMPTY_FILTERS)}
              disabled={!active}
              className="w-full lg:w-auto"
            >
              Clear
            </Button>
          </div>

          {rangeInvalid && (
            <p role="alert" className="mt-2.5 text-xs font-medium text-rose-600 dark:text-rose-400">
              The start date must be on or before the end date.
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <p data-testid="result-count">
              <span className="font-semibold text-slate-900 dark:text-white">
                {rangeInvalid ? 0 : results.length}
              </span>{' '}
              of {data.sessions.length} session{data.sessions.length === 1 ? '' : 's'}
              {active ? ' matching filters' : ''}
            </p>
            {!rangeInvalid && results.length > 0 && (
              <p>
                {formatHours(sumMinutes(results) / 60)} total · {sumMinutes(results)} min
              </p>
            )}
          </div>
        </div>

        {/* Results */}
        {data.sessions.length === 0 ? (
          <EmptyState
            icon={<CalendarClock className="h-5 w-5" />}
            title="No study sessions yet"
            description="Log your first session to start building your history, weekly goal progress and smart alerts."
            actions={
              <>
                <Button onClick={() => navigate('add')}>Add your first session</Button>
                <Button variant="secondary" onClick={loadDemoData} icon={<Sparkles className="h-4 w-4" />}>
                  Load demo data
                </Button>
              </>
            }
          />
        ) : rangeInvalid || results.length === 0 ? (
          <EmptyState
            icon={<FilterX className="h-5 w-5" />}
            title="No matching sessions"
            description="Try a different subject, wider date range or clear all filters to see your full history."
            actions={
              <Button variant="secondary" onClick={() => setFilters(EMPTY_FILTERS)}>
                Clear all filters
              </Button>
            }
          />
        ) : (
          <SessionList
            sessions={results}
            onEdit={(session) => setEditing(session)}
            onDelete={(session) => setDeleting(session)}
          />
        )}
      </Card>

      {/* Edit modal */}
      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title="Edit study session"
        description="Correct any field. Dashboard statistics and alerts update immediately."
      >
        {editing && (
          <SessionForm
            key={editing.id}
            initialSession={editing}
            onSaved={() => setEditing(null)}
            onCancel={() => setEditing(null)}
            compact
          />
        )}
      </Modal>

      {/* Delete confirmation modal */}
      <Modal
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title="Delete this session?"
        description="This cannot be undone, and all dashboard figures will recalculate immediately."
        maxWidthClass="max-w-md"
      >
        {deleting && (
          <div className="space-y-5">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm dark:border-slate-600 dark:bg-slate-800/60">
              <p className="font-semibold text-slate-900 dark:text-white">{deleting.subject}</p>
              <p className="mt-1 text-slate-500 dark:text-slate-400">
                {deleting.date} · {deleting.minutes} minutes · Confidence {deleting.confidence}/5
              </p>
            </div>
            <div className="flex justify-end gap-2.5">
              <Button variant="secondary" onClick={() => setDeleting(null)}>
                Cancel
              </Button>
              <Button variant="danger" icon={<Trash2 className="h-4 w-4" />} onClick={confirmDelete}>
                Delete session
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
