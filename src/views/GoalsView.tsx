import { useState, type FormEvent } from 'react';
import { AlertTriangle, CheckCircle2, Clock3, Flame, Save, Target, TrendingUp } from 'lucide-react';
import { PageIntro } from '../components/layout/AppShell';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardHeading } from '../components/ui/Card';
import { ProgressBar } from '../components/ui/ProgressBar';
import { formatCompactDate } from '../domain/dates';
import { formatConfidence, formatHours } from '../domain/format';
import { MAX_WEEKLY_GOAL_HOURS, sanitizeWeeklyGoal } from '../domain/storage';
import { REVISION_ALERT_DAYS } from '../domain/calculations';
import { useAppData } from '../state/AppDataContext';

const PRESETS = [5, 10, 15, 20, 25] as const;

export function GoalsView() {
  const { data, summary, setWeeklyGoal } = useAppData();
  const [value, setValue] = useState(String(data.settings.weeklyGoalHours));
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const sanitized = sanitizeWeeklyGoal(value);
    if (sanitized === null) {
      setError(`Enter a number between 0 and ${MAX_WEEKLY_GOAL_HOURS} hours.`);
      return;
    }
    setError(null);
    setWeeklyGoal(sanitized);
    setValue(String(sanitized));
  };

  const applyPreset = (hours: number) => {
    setValue(String(hours));
    setError(null);
    setWeeklyGoal(hours);
  };

  const goal = summary.goal;
  const dailyPaceHours = data.settings.weeklyGoalHours / 7;

  return (
    <>
      <PageIntro
        eyebrow="Stay on track"
        title="Weekly study goal"
        description="Your goal applies to a rolling 7-day window: today plus the six preceding days. Change it any time."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Card as="section">
            <CardHeading
              eyebrow="Current progress"
              title={`${formatHours(goal.completedHours)} of ${formatHours(goal.goalHours)}`}
              description="Based on all sessions in the last 7 days"
              action={
                <Badge tone={goal.reached ? 'success' : 'brand'}>
                  {goal.reached ? <CheckCircle2 className="h-3 w-3" /> : <Target className="h-3 w-3" />}
                  {goal.reached ? 'Reached' : 'In progress'}
                </Badge>
              }
            />
            <ProgressBar
              percent={goal.percent}
              label="Goal completion"
              tone={goal.reached ? 'success' : 'brand'}
            />
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/60">
                <p className="eyebrow">Completed</p>
                <p className="font-display mt-1 text-xl font-bold tabular-nums text-slate-900 dark:text-white">
                  {formatHours(goal.completedHours)}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/60">
                <p className="eyebrow">Remaining</p>
                <p className="font-display mt-1 text-xl font-bold tabular-nums text-slate-900 dark:text-white">
                  {formatHours(goal.remainingHours)}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/60">
                <p className="eyebrow">Daily pace</p>
                <p className="font-display mt-1 text-xl font-bold tabular-nums text-slate-900 dark:text-white">
                  {formatHours(dailyPaceHours)}
                </p>
              </div>
            </div>
            {goal.overachievedHours > 0 && (
              <p className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
                <TrendingUp className="h-4 w-4 shrink-0" aria-hidden="true" />
                You exceeded your weekly target by {formatHours(goal.overachievedHours)}.
              </p>
            )}
          </Card>

          <Card as="section">
            <CardHeading
              eyebrow="Revision watchlist"
              title="Subject activity"
              description={`Subjects not studied for ${REVISION_ALERT_DAYS}+ days trigger a revision alert.`}
            />
            {summary.inactivity.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Log sessions to see how recently you studied each subject.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-700/60">
                {summary.inactivity.map((item) => {
                  const overdue = item.daysSince >= REVISION_ALERT_DAYS;
                  const perf = summary.subjectBreakdown.find((s) => s.subject === item.subject);
                  return (
                    <li key={item.subject} className="flex flex-wrap items-center justify-between gap-2 py-3">
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">{item.subject}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Last studied {formatCompactDate(item.lastStudiedDate)}
                          {perf && ` · avg confidence ${formatConfidence(perf.averageConfidence)}`}
                        </p>
                      </div>
                      <Badge tone={overdue ? 'warning' : 'success'}>
                        {overdue ? (
                          <>
                            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                            {item.daysSince}d overdue
                          </>
                        ) : (
                          <>
                            <Flame className="h-3 w-3" aria-hidden="true" />
                            {item.daysSince === 0 ? 'Studied today' : `${item.daysSince}d ago`}
                          </>
                        )}
                      </Badge>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card as="section">
            <CardHeading
              eyebrow="Settings"
              title="Change weekly target"
              description="Quarter-hour precision, saved automatically in this browser."
            />
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label htmlFor="weekly-goal-input" className="label">
                  Target hours per week
                </label>
                <div className="relative">
                  <Target className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                  <input
                    id="weekly-goal-input"
                    type="number"
                    inputMode="decimal"
                    step="0.25"
                    min="0"
                    max={MAX_WEEKLY_GOAL_HOURS}
                    value={value}
                    onChange={(event) => {
                      setValue(event.target.value);
                      setError(null);
                    }}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? 'weekly-goal-error' : undefined}
                    className={`input pl-10 ${error ? 'input-error' : ''}`}
                  />
                </div>
                {error && (
                  <p id="weekly-goal-error" role="alert" className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                    {error}
                  </p>
                )}
              </div>
              <Button type="submit" icon={<Save className="h-4 w-4" />} fullWidth>
                Save weekly goal
              </Button>
            </form>

            <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-700/60">
              <p className="label">Quick presets</p>
              <div className="flex flex-wrap gap-2">
                {PRESETS.map((hours) => (
                  <button
                    key={hours}
                    type="button"
                    aria-pressed={data.settings.weeklyGoalHours === hours}
                    onClick={() => applyPreset(hours)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                      data.settings.weeklyGoalHours === hours
                        ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-500/15 dark:text-brand-200'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {hours}h / week
                  </button>
                ))}
              </div>
            </div>
          </Card>

          <Card>
            <CardHeading eyebrow="How it works" title="Rolling 7-day definition" />
            <div className="space-y-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              <p className="flex items-start gap-2.5">
                <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" aria-hidden="true" />
                <span>The last seven days include today and the six preceding local calendar days.</span>
              </p>
              <p>
                Remaining hours are calculated in whole minutes, so a {formatHours(goal.goalHours)} goal
                with {formatHours(goal.completedHours)} logged is exactly{' '}
                <strong className="text-slate-900 dark:text-white">{formatHours(goal.remainingHours)}</strong>{' '}
                remaining. Sessions outside the 7-day window are excluded from the goal.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
