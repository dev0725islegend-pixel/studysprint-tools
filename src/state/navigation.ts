import {
  BarChart3,
  CalendarClock,
  LayoutDashboard,
  PlusCircle,
  Settings,
  Target,
} from 'lucide-react';
import type { Route } from './useRoute';

export const NAV_ITEMS: ReadonlyArray<{ route: Route; label: string; icon: typeof LayoutDashboard }> = [
  { route: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { route: 'history', label: 'Study History', icon: CalendarClock },
  { route: 'add', label: 'Add Session', icon: PlusCircle },
  { route: 'analytics', label: 'Analytics', icon: BarChart3 },
  { route: 'goals', label: 'Goals', icon: Target },
  { route: 'settings', label: 'Settings', icon: Settings },
];

export const ROUTE_TITLES: Record<Route, string> = {
  dashboard: 'Dashboard',
  history: 'Study History',
  add: 'Add Session',
  analytics: 'Analytics',
  goals: 'Weekly Goals',
  settings: 'Settings',
};
