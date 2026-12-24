import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCompactDate } from '../../domain/dates';
import { formatHours, formatHoursDecimal } from '../../domain/format';
import { colorForIndex } from '../../domain/palette';
import type { DailyPoint, SubjectPerformance } from '../../domain/types';

function ChartTooltip({
  active,
  payload,
  label,
  kind,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: Record<string, unknown> }>;
  label?: string;
  kind: 'daily' | 'subject';
}) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  const minutes = Number(point.minutes ?? 0);
  const sessions = Number(point.sessions ?? 0);

  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-slate-600 dark:bg-slate-800">
      <p className="font-semibold text-slate-900 dark:text-white">
        {kind === 'daily' && typeof point.date === 'string'
          ? formatCompactDate(point.date)
          : String(point.subject ?? label ?? '')}
      </p>
      <p className="mt-0.5 text-slate-600 dark:text-slate-300">
        {formatHours(minutes / 60)} · {sessions} session{sessions === 1 ? '' : 's'}
      </p>
      {kind === 'subject' && typeof point.averageConfidence === 'number' && (
        <p className="mt-0.5 text-slate-500 dark:text-slate-400">
          Avg confidence {point.averageConfidence.toFixed(1)}/5
        </p>
      )}
    </div>
  );
}

export function DailyStudyChart({ data }: { data: readonly DailyPoint[] }) {
  const maxHours = Math.max(1, ...data.map((point) => point.hours));
  const axisMax = Math.ceil(maxHours);

  return (
    <div>
      <div role="img" aria-label="Bar chart of study hours for each of the last seven days" className="h-56 w-full sm:h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={[...data]} margin={{ top: 8, right: 6, left: -22, bottom: 0 }} barCategoryGap="26%">
            <CartesianGrid vertical={false} strokeDasharray="3 4" stroke="#e2e8f0" className="dark:opacity-20" />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#64748b', fontSize: 11, fontWeight: 600 }}
              dy={6}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              domain={[0, axisMax]}
              allowDecimals={false}
              tickFormatter={(value: number) => `${value}h`}
              tick={{ fill: '#94a3b8', fontSize: 11 }}
            />
            <Tooltip
              cursor={{ fill: 'rgba(99, 102, 241, 0.08)' }}
              content={<ChartTooltip kind="daily" />}
            />
            <Bar dataKey="hours" radius={[7, 7, 3, 3]} maxBarSize={44}>
              {data.map((point) => (
                <Cell
                  key={point.date}
                  fill={point.date === data[data.length - 1]?.date ? '#6366f1' : '#a5b4fc'}
                  opacity={point.minutes === 0 ? 0.35 : 1}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ul className="sr-only" aria-label="Daily study time over the last seven days">
        {data.map((point) => (
          <li key={point.date}>
            {point.date}: {formatHours(point.minutes / 60)} across {point.sessions} session
            {point.sessions === 1 ? '' : 's'}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SubjectDistributionChart({ data }: { data: readonly SubjectPerformance[] }) {
  const total = data.reduce((sum, item) => sum + item.minutes, 0);

  return (
    <div className="grid items-center gap-5 sm:grid-cols-[150px_minmax(0,1fr)] xl:grid-cols-[166px_minmax(0,1fr)]">
      <div role="img" aria-label="Donut chart showing study time share per subject" className="relative mx-auto h-44 w-44">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={[...data]}
              dataKey="minutes"
              nameKey="subject"
              innerRadius={48}
              outerRadius={72}
              paddingAngle={2}
              stroke="none"
              isAnimationActive={false}
            >
              {data.map((item, index) => (
                <Cell key={item.subject} fill={colorForIndex(index)} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip kind="subject" />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {formatHoursDecimal(total / 60)}
          </span>
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">total</span>
        </div>
      </div>

      <ul className="space-y-2">
        {data.map((item, index) => (
          <li key={item.subject} className="flex items-center justify-between gap-2 text-xs sm:text-[13px]">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: colorForIndex(index) }}
                aria-hidden="true"
              />
              <span className="break-words font-medium text-slate-700 dark:text-slate-200">
                {item.subject}
              </span>
            </div>
            <div className="shrink-0 whitespace-nowrap text-right tabular-nums">
              <span className="font-semibold text-slate-900 dark:text-white">
                {Math.round(item.share * 100)}%
              </span>
              <span className="ml-1.5 text-slate-500 dark:text-slate-400">
                {formatHours(item.minutes / 60)}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SubjectHoursChart({ data }: { data: readonly SubjectPerformance[] }) {
  return (
    <div
      role="img"
      aria-label="Horizontal bar chart of study hours per subject"
      style={{ height: `${Math.max(240, data.length * 48)}px` }}
      className="w-full"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={[...data]}
          layout="vertical"
          margin={{ top: 4, right: 20, left: 8, bottom: 4 }}
          barCategoryGap="24%"
        >
          <CartesianGrid horizontal={false} strokeDasharray="3 4" stroke="#e2e8f0" className="dark:opacity-20" />
          <XAxis
            type="number"
            axisLine={false}
            tickLine={false}
            tickFormatter={(value: number) => `${value}h`}
            tick={{ fill: '#94a3b8', fontSize: 11 }}
          />
          <YAxis
            type="category"
            dataKey="subject"
            width={110}
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#64748b', fontSize: 12, fontWeight: 600 }}
          />
          <Tooltip cursor={{ fill: 'rgba(99, 102, 241, 0.06)' }} content={<ChartTooltip kind="subject" />} />
          <Bar dataKey="hours" radius={[0, 6, 6, 0]} maxBarSize={26} isAnimationActive={false}>
            {data.map((item, index) => (
              <Cell key={item.subject} fill={colorForIndex(index)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
