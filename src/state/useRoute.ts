import { useCallback, useEffect, useState } from 'react';

export const ROUTES = ['dashboard', 'history', 'add', 'analytics', 'goals', 'settings'] as const;
export type Route = (typeof ROUTES)[number];

export function getRouteFromHash(hash: string): Route {
  const clean = hash.replace(/^#\/?/, '').toLowerCase();
  return (ROUTES as readonly string[]).includes(clean) ? (clean as Route) : 'dashboard';
}

export function useRoute(): [Route, (route: Route) => void] {
  const [route, setRoute] = useState<Route>(() => getRouteFromHash(window.location.hash));

  useEffect(() => {
    const onHashChange = () => setRoute(getRouteFromHash(window.location.hash));
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((next: Route) => {
    window.location.hash = `#${next}`;
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  return [route, navigate];
}
