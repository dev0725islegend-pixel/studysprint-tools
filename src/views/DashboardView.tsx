import {
  ArrowRight,
  Award,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Flame,
  PlusCircle,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { AlertsPanel } from '../components/dashboard/AlertsPanel';
import { DailyStudyChart, SubjectDistributionChart } from '../components/charts/StudyCharts';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { buttonLinkClass } from '../components/ui/buttonStyles';
import { Card, CardHeading } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { ProgressBar } from '../components/ui/ProgressBar';
import { formatLongDate } from '../domain/dates';
import { formatConfidence, formatHours, formatHoursDecimal, pluralize } from '../domain/format';
import { useAppData } from '../state/AppDataContext';
import type { Route } from '../state/useRoute';

function greetingForHour(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function DashboardView({ navigate }: { navigate: (route: Route) => void }) {
  const { data, today, summary, loadDemoData } = useAppData();
  const isEmpty = data.sessions.length === 0;
  const deltaMinutes = summary.totalMinutes7d - summary.previous7dMinutes;
  const dailyPaceMinutes = Math.round((data.settings.weeklyGoalHours * 60) / 7);

  return (
    <>
      {/* Hero */}
      <div className="card mb-6 overflow-hidden">
        <div className="flex flex-col gap-5 p-5 sm:p-7 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              <CalendarDays className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" aria-hidden="true" />
              {formatLongDate(today)}
            </div>
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
              {greetingForHour(new Date().getHours())},{' '}
              <span className="text-brand-600 dark:text-brand-400">keep sprinting</span>
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
              {isEmpty
                ? `Log your first session to unlock weekly analytics, subject insights and smart revision alerts. Daily pace for a ${formatHours(data.settings.weeklyGoalHours)} goal is about ${dailyPaceMinutes} min.`
                : `You studied ${formatHours(summary.totalHours7d)} over the last 7 days across ${pluralize(summary.sessionCount7d, 'session')}. Today: ${formatHours(summary.todayMinutes / 60)}.`}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <a href="#add" onClick={(event) => { event.preventDefault(); navigate('add'); }} className={buttonLinkClass('primary', 'lg')}>
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              Add Session
            </a>
            <a href="#goals" onClick={(event) => { event.preventDefault(); navigate('goals'); }} className={buttonLinkClass('secondary', 'lg')}>
              <Target className="h-4 w-4" aria-hidden="true" />
              Goal
            </a>
          </div>
        </div>
      </div>

      {isEmpty && (
        <div className="card mb-6">
          <EmptyState
            icon={<Sparkles className="h-5 w-5" />}
            title="Welcome to StudySprint"
            description="Your dashboard is ready. Add a real session to start tracking, or load clearly labeled fictional demo data to explore every chart and alert."
            actions={
              <>
                <Button onClick={() => navigate('add')} icon={<PlusCircle className="h-4 w-4" />}>
                  Add your first session
                </Button>
                <Button variant="secondary" onClick={loadDemoData} icon={<Sparkles className="h-4 w-4" />}>
                  Load demo data
                </Button>
              </>
            }
          />
        </div>
      )}

      {/* Key metrics */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <div className="flex items-start justify-between gap-2">
            <p className="eyebrow">Hours · 7 days</p>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
              <Clock3 className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="font-display mt-3 text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
            {formatHoursDecimal(summary.totalHours7d)}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
            {deltaMinutes === 0 ? (
              <span className="text-slate-500 dark:text-slate-400">Same as previous 7 days</span>
            ) : deltaMinutes > 0 ? (
              <Badge tone="success">
                <TrendingUp className="h-3 w-3" aria-hidden="true" />
                +{formatHours(deltaMinutes / 60)} vs prior week
              </Badge>
            ) : (
              <Badge tone="warning">
                <TrendingDown className="h-3 w-3" aria-hidden="true" />
                {formatHours(deltaMinutes / 60)} vs prior week
              </Badge>
            )}
          </div>
        </Card>

        <Card>
          <div className="flex items-start justify-between gap-2">
            <p className="eyebrow">Sessions · 7 days</p>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300">
              <BarChart3 className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="font-display mt-3 text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
            {summary.sessionCount7d}
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {summary.allTimeSessionCount} total recorded
          </p>
        </Card>

        <Card>
          <div className="flex items-start justify-between gap-2">
            <p className="eyebrow">Confidence · 7 days</p>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
              <Award className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="font-display mt-3 text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
            {summary.averageConfidence7d === null ? '—' : summary.averageConfidence7d.toFixed(1)}
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {summary.averageConfidence7d === null
              ? 'Log a session to see this'
              : `${formatConfidence(summary.averageConfidence7d)} average rating`}
          </p>
        </Card>

        <Card>
          <div className="flex items-start justify-between gap-2">
            <p className="eyebrow">Weakest subject</p>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300">
              <Zap className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="font-display mt-3 truncate text-2xl font-bold text-slate-900 dark:text-white">
            {summary.weakestSubject?.subject ?? '—'}
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {summary.weakestSubject
              ? `${formatConfidence(summary.weakestSubject.averageConfidence)} · ${formatHours(summary.weakestSubject.minutes / 60)} studied`
              : 'Needs at least one session'}
          </p>
        </Card>
      </div>

      {/* Charts row */}
      <div className="mb-6 grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Card as="section">
          <CardHeading
            eyebrow="Last 7 days"
            title="Daily study time"
            description="Today and the six preceding days · hover or tap for details"
          />
          <DailyStudyChart data={summary.dailySeries} />
        </Card>

        <Card as="section">
          <CardHeading
            eyebrow="Distribution"
            title="Time by subject"
            description="Share of study time in the last 7 days"
          />
          {summary.subjectBreakdown.length === 0 ? (
            <EmptyState
              icon={<BarChart3 className="h-5 w-5" />}
              title="No subject data yet"
              description="Your subject distribution chart will appear as soon as you log a session."
            />
          ) : (
            <SubjectDistributionChart data={summary.subjectBreakdown} />
          )}
        </Card>
      </div>

      {/* Goal + alerts + highlights */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Card as="section">
            <CardHeading
              eyebrow="Weekly target"
              title="Goal progress"
              description="Rolling 7-day window including today"
              action={
                <a
                  href="#goals"
                  onClick={(event) => { event.preventDefault(); navigate('goals'); }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
                >
                  Adjust goal <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              }
            />
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="font-display text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
                  {formatHours(summary.totalHours7d)}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  of {formatHours(summary.goal.goalHours)} target
                </p>
              </div>
              <Badge tone={summary.goal.reached ? 'success' : 'brand'}>
                {summary.goal.reached ? (
                  <>
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Goal reached
                  </>
                ) : (
                  `${formatHours(summary.goal.remainingHours)} remaining`
                )}
              </Badge>
            </div>
            <ProgressBar
              percent={summary.goal.percent}
              label="Weekly completion"
              tone={summary.goal.reached ? 'success' : 'brand'}
            />
            <p className="mt-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              {summary.goal.remainingHours > 0
                ? `${formatHours(summary.goal.remainingHours)} left to reach your target within the rolling 7-day window.`
                : summary.goal.overachievedHours > 0
                  ? `You exceeded your weekly target by ${formatHours(summary.goal.overachievedHours)}.`
                  : 'Target achieved exactly. Consistency wins!'}
            </p>
          </Card>

          <AlertsPanel alerts={summary.alerts} />
        </div>

        <div className="space-y-6">
          <Card as="section">
            <CardHeading
              eyebrow="Focus signal"
              title="Weakest subject"
              description="Lowest average confidence in the last 7 days"
            />
            {summary.weakestSubject ? (
              <div className="rounded-xl border border-amber-200/80 bg-amber-50/60 p-4 dark:border-amber-500/25 dark:bg-amber-500/10">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    {summary.weakestSubject.subject}
                  </p>
                  <Badge tone="warning">
                    {formatConfidence(summary.weakestSubject.averageConfidence)}
                  </Badge>
                </div>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                  {pluralize(summary.weakestSubject.sessions, 'session')} ·{' '}
                  {formatHours(summary.weakestSubject.minutes / 60)} studied this week
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Confidence is averaged across each subject's sessions. Consider a short revision block for this topic.
                </p>
              </div>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Log sessions with confidence ratings to identify where you need the most revision.
              </p>
            )}
          </Card>

          <Card as="section">
            <CardHeading eyebrow="Momentum" title="Study streak" description="Consecutive days with at least one session" />
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300">
                <Flame className="h-7 w-7" aria-hidden="true" />
              </div>
              <div>
                <p className="font-display text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
                  {summary.streakDays}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {pluralize(summary.streakDays, 'day')} · {formatHours(summary.todayMinutes / 60)} today
                </p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-7 gap-1.5" aria-label="Study activity in the last seven days">
              {summary.dailySeries.map((day) => (
                <div key={day.date} className="flex flex-col items-center gap-1">
                  <div
                    className={`h-8 w-full rounded-lg ${day.minutes > 0 ? 'bg-brand-500 dark:bg-brand-500' : 'bg-slate-100 dark:bg-slate-700'}`}
                    title={`${day.date}: ${formatHours(day.minutes / 60)}`}
                  />
                  <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                    {day.label}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
