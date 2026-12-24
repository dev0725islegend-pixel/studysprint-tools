import { AlertTriangle, BellRing, CheckCircle2, Info } from 'lucide-react';
import type { SmartAlert } from '../../domain/types';
import { Card, CardHeading } from '../ui/Card';

const TONE_STYLES = {
  warning: {
    container: 'border-amber-200 bg-amber-50/80 dark:border-amber-500/30 dark:bg-amber-500/10',
    icon: 'text-amber-600 dark:text-amber-400',
    Icon: AlertTriangle,
  },
  info: {
    container: 'border-brand-200 bg-brand-50/80 dark:border-brand-500/30 dark:bg-brand-500/10',
    icon: 'text-brand-600 dark:text-brand-400',
    Icon: Info,
  },
  success: {
    container: 'border-emerald-200 bg-emerald-50/80 dark:border-emerald-500/30 dark:bg-emerald-500/10',
    icon: 'text-emerald-600 dark:text-emerald-400',
    Icon: CheckCircle2,
  },
} as const;

export function AlertsPanel({ alerts }: { alerts: readonly SmartAlert[] }) {
  return (
    <Card as="section">
      <CardHeading
        eyebrow="Live insights"
        title="Smart alerts"
        description="Recalculated from your recorded dates and weekly target."
        action={<BellRing className="h-4 w-4 text-slate-400" aria-hidden="true" />}
      />
      <ul className="space-y-2.5" aria-label="Smart alerts">
        {alerts.map((alert) => {
          const { container, icon, Icon } = TONE_STYLES[alert.tone];
          return (
            <li key={alert.id} className={`flex items-start gap-3 rounded-xl border p-3.5 ${container}`}>
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${icon}`} aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
                  {alert.title}
                </p>
                <p className="mt-0.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {alert.message}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
