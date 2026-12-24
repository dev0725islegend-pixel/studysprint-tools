import { useMemo, useState } from 'react';
import { BarChart3, CalendarRange, PlusCircle, TrendingUp } from 'lucide-react';
import { SubjectHoursChart } from '../components/charts/StudyCharts';
import { PageIntro } from '../components/layout/AppShell';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardHeading } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { calculateSubjectBreakdown, getLastSevenDaysSessions, identifyWeakestSubject, totalMinutes } from '../domain/calculations';
import { formatCompactDate } from '../domain/dates';
import { formatConfidence, formatHours, formatHoursDecimal } from '../domain/format';
import { useAppData } from '../state/AppDataContext';
import type { Route } from '../state/useRoute';

type Scope = '7d' | 'all';

export function AnalyticsView({ navigate }: { navigate: (route: Route) => void }) {
  const { data, today, summary } = useAppData();
  const [scope, setScope] = useState<Scope>('7d');

  const scopedSessions = useMemo(
    () => (scope === '7d' ? getLastSevenDaysSessions(data.sessions, today) : data.sessions),
    [scope, data.sessions, today],
  );
  const breakdown = useMemo(() => calculateSubjectBreakdown(scopedSessions), [scopedSessions]);
  const weakest = useMemo(() => identifyWeakestSubject(breakdown), [breakdown]);
  const strongestByConfidence = useMemo(() => {
    if (breakdown.length === 0) return null;
    return [...breakdown].sort((a, b) =>
      b.averageConfidence !== a.averageConfidence
        ? b.averageConfidence - a.averageConfidence
        : b.minutes - a.minutes,
    )[0] ?? null;
  }, [breakdown]);
  const scopedMinutes = totalMinutes(scopedSessions);
  const scopedConfidence = scopedSessions.length === 0
    ? null
    : scopedSessions.reduce((acc, item) => acc + item.confidence, 0) / scopedSessions.length;

  const lastDateBySubject = useMemo(() => {
    const map = new Map<string, string>();
    for (const session of data.sessions) {
      const current = map.get(session.subject);
      if (!current || session.date > current) map.set(session.subject, session.date);
    }
    return map;
  }, [data.sessions]);

  const scopeLabel = scope === '7d' ? 'last 7 days' : 'all time';

  return (
    <>
      <PageIntro
        eyebrow="Understand your study patterns"
        title="Subject analytics"
        description="Compare study time and recorded confidence across subjects. All figures come directly from your sessions."
        action={
          <div role="group" aria-label="Analytics time range" className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-600 dark:bg-slate-800">
            {([['7d', 'Last 7 days'], ['all', 'All time']] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={scope === value}
                onClick={() => setScope(value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  scope === value
                    ? 'bg-brand-600 text-white shadow-sm dark:bg-brand-500'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        }
      />

      {breakdown.length === 0 ? (
        <Card>
          <EmptyState
            icon={<BarChart3 className="h-5 w-5" />}
            title={scope === '7d' ? 'No sessions in the last 7 days' : 'No study sessions yet'}
            description="Add a session to see subject-by-subject hours, confidence averages and performance comparisons."
            actions={<Button onClick={() => navigate('add')} icon={<PlusCircle className="h-4 w-4" />}>Add a session</Button>}
          />
        </Card>
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card>
              <p className="eyebrow">Study time · {scopeLabel}</p>
              <p className="font-display mt-2 text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
                {formatHoursDecimal(scopedMinutes / 60)}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {formatHours(scopedMinutes / 60)} across {scopedSessions.length} session{scopedSessions.length === 1 ? '' : 's'}
              </p>
            </Card>
            <Card>
              <p className="eyebrow">Subjects studied</p>
              <p className="font-display mt-2 text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
                {breakdown.length}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {scope === '7d' ? `${summary.dailySeries.filter((d) => d.minutes > 0).length} active days this week` : 'Distinct subjects recorded'}
              </p>
            </Card>
            <Card>
              <p className="eyebrow">Avg confidence</p>
              <p className="font-display mt-2 text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
                {scopedConfidence === null ? '—' : scopedConfidence.toFixed(1)}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {formatConfidence(scopedConfidence)} mean rating
              </p>
            </Card>
            <Card>
              <p className="eyebrow">Needs most revision</p>
              <p className="font-display mt-2 truncate text-2xl font-bold text-slate-900 dark:text-white">
                {weakest?.subject ?? '—'}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {weakest ? `${formatConfidence(weakest.averageConfidence)} average confidence` : 'No data'}
              </p>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <Card as="section">
              <CardHeading
                eyebrow="Study time"
                title={`Hours per subject · ${scopeLabel}`}
                description="Sorted by total minutes studied"
              />
              <SubjectHoursChart data={breakdown} />
            </Card>

            <Card as="section">
              <CardHeading
                eyebrow="Confidence insight"
                title="Where you feel strongest"
                description="Highest average confidence in this scope"
              />
              {strongestByConfidence && (
                <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-4 dark:border-emerald-500/25 dark:bg-emerald-500/10">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      {strongestByConfidence.subject}
                    </p>
                    <Badge tone="success">
                      <TrendingUp className="h-3 w-3" aria-hidden="true" />
                      {formatConfidence(strongestByConfidence.averageConfidence)}
                    </Badge>
                  </div>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                    {formatHours(strongestByConfidence.minutes / 60)} studied across{' '}
                    {strongestByConfidence.sessions} session{strongestByConfidence.sessions === 1 ? '' : 's'}.
                  </p>
                </div>
              )}
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/50">
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  <CalendarRange className="h-3.5 w-3.5" aria-hidden="true" />
                  Understanding the metric
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  Average confidence is the arithmetic mean of the 1–5 ratings you recorded for each
                  subject. The weakest subject is the lowest mean rating; ties are broken by fewer
                  minutes studied, then alphabetically.
                </p>
              </div>
            </Card>
          </div>

          <Card padded={false} className="mt-6 overflow-hidden">
            <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-700/60">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Subject breakdown
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Detailed figures for {scopeLabel}
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className="bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                  <tr>
                    <th scope="col" className="px-5 py-3">Subject</th>
                    <th scope="col" className="px-5 py-3 text-right">Sessions</th>
                    <th scope="col" className="px-5 py-3 text-right">Time</th>
                    <th scope="col" className="px-5 py-3 text-right">Share</th>
                    <th scope="col" className="px-5 py-3 text-right">Avg confidence</th>
                    <th scope="col" className="px-5 py-3 text-right">Last studied</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                  {breakdown.map((item) => (
                    <tr key={item.subject} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                      <td className="px-5 py-3.5 font-semibold text-slate-900 dark:text-white">
                        <span className="flex items-center gap-2">
                          {item.subject}
                          {weakest?.subject === item.subject && <Badge tone="warning">Weakest</Badge>}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right tabular-nums text-slate-600 dark:text-slate-300">
                        {item.sessions}
                      </td>
                      <td className="px-5 py-3.5 text-right font-semibold tabular-nums text-slate-900 dark:text-white">
                        {formatHours(item.minutes / 60)}
                      </td>
                      <td className="px-5 py-3.5 text-right tabular-nums text-slate-600 dark:text-slate-300">
                        {Math.round(item.share * 100)}%
                      </td>
                      <td className="px-5 py-3.5 text-right tabular-nums text-slate-600 dark:text-slate-300">
                        {formatConfidence(item.averageConfidence)}
                      </td>
                      <td className="px-5 py-3.5 text-right text-slate-500 dark:text-slate-400">
                        {lastDateBySubject.get(item.subject)
                          ? formatCompactDate(lastDateBySubject.get(item.subject)!)
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </>
  );
}
