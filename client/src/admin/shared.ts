import type { ShopProfile, StockMeta } from '../api';
import type { AdminTab } from './tabs';

export interface PanelProps {
  setTab: (tab: AdminTab) => void;
  notify: (tone: 'success' | 'error' | 'warning', message: string) => void;
  meta: StockMeta | null;
  refreshMeta: () => void;
  profile: ShopProfile | null;
  refreshProfile: () => void;
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return 'Not published yet';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Not published yet';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  }).format(date);
}

/** Expiry end-of-day check matching the server rule (expired items publish as out of stock). */
export function isExpired(expiry: string): boolean {
  if (!expiry) return false;
  const m = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(expiry.trim());
  if (!m) return false;
  const year = Number(m[1]);
  const month = m[2] ? Number(m[2]) : 12;
  const day = m[3] ? Number(m[3]) : new Date(year, month, 0).getDate();
  const end = new Date(year, month - 1, day, 23, 59, 59, 999);
  return end.getFullYear() === year && end.getMonth() === month - 1 && end < new Date();
}
