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

/** QR target follows the site origin being viewed, so a stale localhost env cannot produce a localhost QR. */
export function qrUrl(): string {
  const site = window.location.origin;
  const suffix = site && /^https?:\/\//i.test(site) ? `?site=${encodeURIComponent(site)}` : '';
  return `${apiUrl('/api/qr')}${suffix}`;
}

const TOKEN_KEY = 'pharmacy_admin_token';

/**
 * Session token for Admin when the backend is on another domain (e.g. Vercel + Render).
 * Browsers can block third-party cookies across unrelated domains; a Bearer header
 * avoids cookies entirely and is never attached automatically by other sites.
 */
export function getAdminToken(): string | null {
  try { return window.sessionStorage.getItem(TOKEN_KEY); } catch { return null; }
}

export function setAdminToken(token: string): void {
  try { window.sessionStorage.setItem(TOKEN_KEY, token); } catch { /* storage unavailable */ }
}

export function clearAdminToken(): void {
  try { window.sessionStorage.removeItem(TOKEN_KEY); } catch { /* storage unavailable */ }
}

export function addAuthHeader(headers: Headers): void {
  const token = getAdminToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
}
