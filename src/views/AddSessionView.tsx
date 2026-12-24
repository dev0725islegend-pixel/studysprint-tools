import { ArrowRight, CheckCircle2, ClipboardList, ShieldCheck } from 'lucide-react';
import { PageIntro } from '../components/layout/AppShell';
import { SessionForm } from '../components/sessions/SessionForm';
import { Button } from '../components/ui/Button';
import { buttonLinkClass } from '../components/ui/buttonStyles';
import { Card, CardHeading } from '../components/ui/Card';

export function AddSessionView({ navigate }: { navigate: (route: 'dashboard' | 'history' | 'add') => void }) {
  return (
    <>
      <PageIntro
        eyebrow="Log your progress"
        title="Add a study session"
        description="Every entry immediately updates your dashboard, weekly goal, subject analytics and revision alerts."
        action={
          <Button
            variant="secondary"
            onClick={() => navigate('dashboard')}
            icon={<ArrowRight className="h-4 w-4" />}
          >
            View dashboard
          </Button>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <Card as="section">
          <CardHeading
            eyebrow="Session details"
            title="What did you study?"
            description="All fields are required. Dates cannot be in the future."
          />
          <SessionForm />
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeading title="Good logging habits" eyebrow="Tips" />
            <ul className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
              <li className="flex items-start gap-2.5">
                <ClipboardList className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" aria-hidden="true" />
                <span>Log multiple sessions for the same subject on the same day — they all count.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" aria-hidden="true" />
                <span>Rate confidence honestly so your weakest subject reflects where to revise.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" aria-hidden="true" />
                <span>Sessions are saved locally in your browser. Exact duplicates are blocked.</span>
              </li>
            </ul>
          </Card>
          <Card>
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              After saving, head back to your{' '}
              <a href="#dashboard" onClick={(e) => { e.preventDefault(); navigate('dashboard'); }} className="font-semibold text-brand-600 hover:underline dark:text-brand-400">
                dashboard
              </a>{' '}
              or{' '}
              <a href="#history" onClick={(e) => { e.preventDefault(); navigate('history'); }} className="font-semibold text-brand-600 hover:underline dark:text-brand-400">
                study history
              </a>{' '}
              to review and edit records.
            </p>
            <div className="mt-3">
              <a href="#dashboard" onClick={(e) => { e.preventDefault(); navigate('dashboard'); }} className={buttonLinkClass('secondary', 'sm')}>
                Open dashboard
              </a>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
