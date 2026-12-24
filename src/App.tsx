import { AppShell } from './components/layout/AppShell';
import { InlineBanner, Toast } from './components/ui/Feedback';
import { AppDataProvider, useAppData } from './state/AppDataContext';
import { useRoute } from './state/useRoute';
import { AddSessionView } from './views/AddSessionView';
import { AnalyticsView } from './views/AnalyticsView';
import { DashboardView } from './views/DashboardView';
import { GoalsView } from './views/GoalsView';
import { HistoryView } from './views/HistoryView';
import { SettingsView } from './views/SettingsView';

function StudySprintApp() {
  const [route, navigate] = useRoute();
  const { warning, dismissWarning, toast, dismissToast } = useAppData();

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-brand-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>
      <AppShell route={route} navigate={navigate}>
        {warning && <InlineBanner message={warning} onDismiss={dismissWarning} />}
        {route === 'dashboard' && <DashboardView navigate={navigate} />}
        {route === 'history' && <HistoryView navigate={navigate} />}
        {route === 'add' && <AddSessionView navigate={navigate} />}
        {route === 'analytics' && <AnalyticsView navigate={navigate} />}
        {route === 'goals' && <GoalsView />}
        {route === 'settings' && <SettingsView />}
      </AppShell>
      {toast && <Toast message={toast.message} tone={toast.tone} onDismiss={dismissToast} />}
    </>
  );
}

export default function App() {
  return (
    <AppDataProvider>
      <StudySprintApp />
    </AppDataProvider>
  );
}
