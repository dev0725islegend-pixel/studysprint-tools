import { useState } from 'react';
import { Database, Download, Moon, ShieldCheck, Sparkles, Sun, Trash2 } from 'lucide-react';
import { PageIntro } from '../components/layout/AppShell';
import { Button } from '../components/ui/Button';
import { Card, CardHeading } from '../components/ui/Card';
import { Modal } from '../components/ui/Modal';
import { sessionsToCSV } from '../domain/filtering';
import { STORAGE_KEY, STORAGE_VERSION } from '../domain/storage';
import { useAppData } from '../state/AppDataContext';

function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function SettingsView() {
  const { data, today, setTheme, loadDemoData, clearAllData, notify } = useAppData();
  const [confirmClear, setConfirmClear] = useState(false);
  const isDark = data.settings.theme === 'dark';

  const exportCSV = () => {
    downloadFile(`studysprint-sessions-${today}.csv`, sessionsToCSV(data.sessions), 'text/csv;charset=utf-8');
    notify('Exported sessions as CSV.');
  };

  const exportJSON = () => {
    downloadFile(
      `studysprint-backup-${today}.json`,
      JSON.stringify(data, null, 2),
      'application/json;charset=utf-8',
    );
    notify('Exported full backup as JSON.');
  };

  const handleClear = () => {
    clearAllData();
    setConfirmClear(false);
  };

  return (
    <>
      <PageIntro
        eyebrow="Preferences & data"
        title="Settings"
        description="StudySprint stores everything locally in your browser — no account, no server, no tracking."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card as="section">
          <CardHeading eyebrow="Appearance" title="Theme" description="Choose the look that helps you focus." />
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              aria-pressed={!isDark}
              onClick={() => setTheme('light')}
              className={`flex items-center gap-2.5 rounded-xl border p-3.5 text-sm font-semibold transition ${
                !isDark
                  ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <Sun className="h-4 w-4" aria-hidden="true" /> Light
            </button>
            <button
              type="button"
              aria-pressed={isDark}
              onClick={() => setTheme('dark')}
              className={`flex items-center gap-2.5 rounded-xl border p-3.5 text-sm font-semibold transition ${
                isDark
                  ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <Moon className="h-4 w-4" aria-hidden="true" /> Dark
            </button>
          </div>
        </Card>

        <Card as="section">
          <CardHeading eyebrow="Your data" title="Export records" description="Download a portable copy of your study history." />
          <div className="flex flex-wrap gap-2.5">
            <Button variant="secondary" icon={<Download className="h-4 w-4" />} onClick={exportCSV}>
              Export CSV
            </Button>
            <Button variant="secondary" icon={<Download className="h-4 w-4" />} onClick={exportJSON}>
              Export JSON backup
            </Button>
          </div>
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            {data.sessions.length} session{data.sessions.length === 1 ? '' : 's'} currently stored.
          </p>
        </Card>

        <Card as="section">
          <CardHeading
            eyebrow="Local storage"
            title="How your data is saved"
            description="Versioned browser localStorage — no login required."
          />
          <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
            <li className="flex items-start gap-2.5">
              <Database className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" aria-hidden="true" />
              <span>Key: <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-slate-800">{STORAGE_KEY}</code> (schema v{STORAGE_VERSION})</span>
            </li>
            <li className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" aria-hidden="true" />
              <span>Dates are stored as local calendar dates (YYYY-MM-DD) to prevent timezone shifts.</span>
            </li>
            <li>
              Clearing browser site data removes your records. Export a JSON backup first if you use multiple devices.
            </li>
          </ul>
        </Card>

        <Card as="section">
          <CardHeading
            eyebrow="Sample & reset"
            title="Demo data and cleanup"
            description="Fictional records are added only when you explicitly request them."
          />
          <div className="flex flex-wrap gap-2.5">
            <Button variant="secondary" icon={<Sparkles className="h-4 w-4" />} onClick={loadDemoData}>
              Load demo data
            </Button>
            <Button
              variant="ghost"
              icon={<Trash2 className="h-4 w-4" />}
              onClick={() => setConfirmClear(true)}
              disabled={data.sessions.length === 0}
              className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-500/15"
            >
              Delete all sessions
            </Button>
          </div>
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            Demo entries are fictional sample data for exploring charts and alerts.
          </p>
        </Card>
      </div>

      <Modal
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        title="Delete all study sessions?"
        description="Every record will be permanently removed from this browser. This cannot be undone."
        maxWidthClass="max-w-md"
      >
        <div className="flex justify-end gap-2.5">
          <Button variant="secondary" onClick={() => setConfirmClear(false)}>
            Cancel
          </Button>
          <Button variant="danger" icon={<Trash2 className="h-4 w-4" />} onClick={handleClear}>
            Delete all {data.sessions.length} sessions
          </Button>
        </div>
      </Modal>
    </>
  );
}
