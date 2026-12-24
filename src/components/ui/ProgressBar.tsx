interface ProgressBarProps {
  /** Percentage 0..100 (values above 100 are clamped visually). */
  percent: number;
  label?: string;
  tone?: 'brand' | 'success';
}

export function ProgressBar({ percent, label, tone = 'brand' }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, percent));
  const fill = tone === 'success'
    ? 'bg-emerald-500 dark:bg-emerald-400'
    : 'bg-brand-600 dark:bg-brand-500';

  return (
    <div>
      {label && (
        <div className="mb-2 flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
          <span>Progress</span>
          <span className="font-semibold tabular-nums text-slate-900 dark:text-white">
            {Math.round(percent)}%
          </span>
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={Math.round(percent)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? 'Weekly goal progress'}
        className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700/80"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-300 ${fill}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
