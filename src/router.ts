import { useEffect, useState } from 'react';

export interface RouteInfo {
  pathname: string;
  search: string;
  query: URLSearchParams;
  segments: string[];
}

export function parseHash(hash: string): RouteInfo {
  const raw = hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart = ''] = raw.split('?');
  const pathname = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
  const search = queryPart ? `?${queryPart}` : '';
  const query = new URLSearchParams(queryPart);
  const segments = pathname
    .split('/')
    .filter(Boolean)
    .map((segment) => {
      try {
        return decodeURIComponent(segment);
      } catch {
        return segment;
      }
    });
  return { pathname: pathname.replace(/\/+$/, '') || '/', search, query, segments };
}

export function navigate(path: string): void {
  const next = path.startsWith('#') ? path.slice(1) : path;
  if (window.location.hash.slice(1) === next) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  window.location.hash = next;
}

export function useHashRoute(): RouteInfo {
  const [route, setRoute] = useState<RouteInfo>(() => parseHash(window.location.hash));

  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route.pathname]);

  return route;
}
