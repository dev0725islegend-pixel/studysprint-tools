import { useEffect, useState, type ReactNode } from 'react';
import { BookOpen, Flame, Menu, Moon, PlusCircle, Sparkles, Sun, X } from 'lucide-react';
import { formatHours } from '../../domain/format';
import { useAppData } from '../../state/AppDataContext';
import { NAV_ITEMS, ROUTE_TITLES } from '../../state/navigation';
import type { Route } from '../../state/useRoute';
import { buttonLinkClass } from '../ui/buttonStyles';

interface AppShellProps {
  route: Route;
  navigate: (route: Route) => void;
  children: ReactNode;
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm dark:bg-brand-500">
        <Sparkles className="h-5 w-5" aria-hidden="true" />
      </div>
      {!compact && (
        <div className="min-w-0">
          <p className="font-display text-base font-bold leading-tight text-slate-900 dark:text-white">
            StudySprint
          </p>
          <p className="text-[10px] font-medium tracking-wide text-slate-500 dark:text-slate-400">
            Smart Study Planner
          </p>
        </div>
      )}
    </div>
  );
}

function NavLinks({
  route,
  navigate,
  onSelect,
}: {
  route: Route;
  navigate: (route: Route) => void;
  onSelect?: () => void;
}) {
  return (
    <nav aria-label="Primary" className="space-y-1">
      {NAV_ITEMS.map(({ route: itemRoute, label, icon: Icon }) => {
        const active = route === itemRoute;
        return (
          <a
            key={itemRoute}
            href={`#${itemRoute}`}
            aria-current={active ? 'page' : undefined}
            onClick={(event) => {
              event.preventDefault();
              navigate(itemRoute);
              onSelect?.();
            }}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
              active
                ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
            }`}
          >
            <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
            <span>{label}</span>
          </a>
        );
      })}
    </nav>
  );
}

function SidebarFooter() {
  const { data, summary, setTheme } = useAppData();
  const isDark = data.settings.theme === 'dark';

  return (
    <div className="space-y-3 border-t border-slate-200/80 pt-4 dark:border-slate-700/60">
      <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/60">
        <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <span>Today</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
            <Flame className="h-3 w-3" aria-hidden="true" />
            {summary.streakDays}d streak
          </span>
        </div>
        <p className="font-display mt-1.5 text-lg font-bold text-slate-900 dark:text-white">
          {formatHours(summary.todayMinutes / 60)}
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {summary.todaySessions} session{summary.todaySessions === 1 ? '' : 's'} today
        </p>
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
          <div
            className="h-full rounded-full bg-brand-600 dark:bg-brand-500"
            style={{ width: `${Math.min(100, summary.goal.percent)}%` }}
          />
        </div>
        <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
          {formatHours(summary.totalHours7d)} / {formatHours(data.settings.weeklyGoalHours)} this week
        </p>
      </div>
      <button
        type="button"
        onClick={() => setTheme(isDark ? 'light' : 'dark')}
        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
      >
        {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        {isDark ? 'Light theme' : 'Dark theme'}
      </button>
      <p className="px-3 text-[10px] text-slate-400 dark:text-slate-500">
        IAIB 2026 · Local-first, no account needed
      </p>
    </div>
  );
}

export function AppShell({ route, navigate, children }: AppShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { data, setTheme } = useAppData();
  const isDark = data.settings.theme === 'dark';

  useEffect(() => {
    setDrawerOpen(false);
  }, [route]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  return (
    <div className="min-h-screen w-full overflow-x-hidden">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-slate-200/80 bg-white p-4 lg:flex dark:border-slate-700/60 dark:bg-surface-dark">
        <div className="mb-7 px-1">
          <Brand />
        </div>
        <div className="flex-1 overflow-y-auto">
          <NavLinks route={route} navigate={navigate} />
        </div>
        <SidebarFooter />
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-slate-950/55"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            className="relative flex h-full w-72 max-w-[85vw] flex-col border-r border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-surface-dark"
          >
            <div className="mb-6 flex items-center justify-between">
              <Brand />
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <NavLinks route={route} navigate={navigate} onSelect={() => setDrawerOpen(false)} />
            </div>
            <SidebarFooter />
          </aside>
        </div>
      )}

      {/* Main column */}
      <div className="lg:pl-60">
        <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-700/60 dark:bg-surface-dark/90">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open navigation menu"
                className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="lg:hidden">
                <Brand compact />
              </div>
              <h1 className="font-display truncate text-base font-bold text-slate-900 dark:text-white sm:text-lg">
                {ROUTE_TITLES[route]}
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTheme(isDark ? 'light' : 'dark')}
                aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
                className="hidden rounded-xl border border-slate-200 p-2.5 text-slate-600 transition hover:bg-slate-50 sm:inline-flex lg:hidden dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
              <a href="#add" className={buttonLinkClass('primary', 'sm')}>
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Add Session</span>
                <span className="sm:hidden">Add</span>
              </a>
            </div>
          </div>
        </header>

        <main id="main-content" className="mx-auto max-w-6xl px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-12 lg:pt-7">
          {children}
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md lg:hidden dark:border-slate-700 dark:bg-surface-dark/95"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {([NAV_ITEMS[0], NAV_ITEMS[1], NAV_ITEMS[2], NAV_ITEMS[3], NAV_ITEMS[4]] as typeof NAV_ITEMS).map(
            ({ route: itemRoute, label, icon: Icon }) => {
              const active = route === itemRoute;
              return (
                <a
                  key={itemRoute}
                  href={`#${itemRoute}`}
                  aria-current={active ? 'page' : undefined}
                  onClick={(event) => {
                    event.preventDefault();
                    navigate(itemRoute);
                  }}
                  className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-semibold transition-colors ${
                    active
                      ? 'text-brand-600 dark:text-brand-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {itemRoute === 'add' ? (
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-600 text-white dark:bg-brand-500">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                  ) : (
                    <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  )}
                  <span className="truncate">{itemRoute === 'history' ? 'History' : label}</span>
                </a>
              );
            },
          )}
        </div>
      </nav>
    </div>
  );
}

export function PageIntro({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <p className="eyebrow mb-1.5 flex items-center gap-1.5">
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          {eyebrow}
        </p>
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
          {title}
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-slate-500 dark:text-slate-400">{description}</p>
      </div>
      {action}
    </div>
  );
}
