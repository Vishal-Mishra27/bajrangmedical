/**
 * One shared backend API URL for both the public website and Admin.
 * Configure VITE_API_URL in the root .env (Vite envDir = repo root).
 * In development the Vite proxy forwards `/api` to VITE_API_URL; a production build calls it directly.
 */
const configured = import.meta.env.DEV ? '' : (import.meta.env.VITE_API_URL as string | undefined)?.trim() ?? '';
export const API_BASE = (configured.replace(/\/+$/, '') || '/api');

let origin: string | null = null;
try {
  if (/^https?:\/\//i.test(API_BASE)) origin = new URL(API_BASE).origin;
} catch {
  origin = null;
}

/** Origin of the backend when VITE_API_URL is an absolute URL. */
export const API_ORIGIN = origin;
export const IS_CROSS_ORIGIN_API = origin !== null && origin !== window.location.origin;
export const API_CREDENTIALS: RequestCredentials = IS_CROSS_ORIGIN_API ? 'include' : 'same-origin';

/** Resolve any `/api/...` path against VITE_API_URL. */
export function apiUrl(path: string): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  if (API_BASE === '/api') return clean;
  const root = API_BASE.endsWith('/api') ? API_BASE.slice(0, -'/api'.length) : API_BASE;
  return `${root}${clean}`;
}

/** Resolve `/uploads/...` pharmacist photos against the backend origin if separate. */
export function assetUrl(path: string): string {
  if (!path.startsWith('/uploads/') || !API_ORIGIN) return path;
  return `${API_ORIGIN}${path}`;
}
