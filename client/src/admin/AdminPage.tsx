import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ExternalLink,
  FileSpreadsheet,
  History,
  LayoutDashboard,
  LogOut,
  Pill,
  QrCode,
  Settings,
} from 'lucide-react';
import { ApiError, formatDate, getProfile, getStockMeta, type ShopProfile, type StockMeta } from '../api';
import { FeedbackBanner, Field, TextInput } from './fields';
import DashboardPanel from './DashboardPanel';
import StockManagerPanel from './StockManagerPanel';
import ImportPanel from './ImportPanel';
import HistoryPanel from './HistoryPanel';
import SettingsPanel from './SettingsPanel';
import PosterPanel from './PosterPanel';
import type { PanelProps } from './shared';
import { ADMIN_TABS, type AdminTab } from './tabs';
import { getAuthMe, login, logout, type AuthMe } from './api';
import { useDocumentMeta, useScrollToTop } from '../hooks';
import { primaryButton, Skeleton } from '../components/ui';
import { ThemeToggle } from '../theme';

const ICONS: Record<AdminTab, typeof LayoutDashboard> = {
  dashboard: LayoutDashboard,
  stock: Pill,
  import: FileSpreadsheet,
  history: History,
  settings: Settings,
  poster: QrCode,
};

type Toast = { tone: 'success' | 'error' | 'warning'; message: string };

export default function AdminPage() {
  useDocumentMeta('Admin — Pharmacy Stock & Disclosure', 'Admin tools for weekly medicine stock updates and shop disclosure.');
  useScrollToTop();

  const [params, setParams] = useSearchParams();
  const rawTab = params.get('tab') as AdminTab | null;
  const tab: AdminTab = rawTab && ADMIN_TABS.some((t) => t.id === rawTab) ? rawTab : 'dashboard';
  const setTab = useCallback(
    (next: AdminTab) => setParams(next === 'dashboard' ? {} : { tab: next }, { replace: true }),
    [setParams],
  );

  const [auth, setAuth] = useState<AuthMe | null>(null);
  const [profile, setProfile] = useState<ShopProfile | null>(null);
  const [meta, setMeta] = useState<StockMeta | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const notify = useCallback((tone: Toast['tone'], message: string) => {
    if (tone === 'error' && message === 'Authentication required') {
      setAuth({ authenticated: false, email: null });
      return;
    }
    setToast({ tone, message });
  }, []);

  const refreshMeta = useCallback(() => {
    getStockMeta()
      .then(setMeta)
      .catch((err: unknown) => {
        if (err instanceof ApiError) notify('error', err.message);
      });
  }, [notify]);

  const refreshProfile = useCallback(() => {
    getProfile()
      .then(setProfile)
      .catch((err: unknown) => {
        if (err instanceof ApiError) notify('error', err.message);
      });
  }, [notify]);

  useEffect(() => {
    let active = true;
    getAuthMe()
      .then((result) => {
        if (!active) return;
        setAuth(result);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : 'Could not check sign-in status');
        setAuth({ authenticated: false, email: null });
      });
    getProfile().then((p) => { if (active) setProfile(p); }).catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (auth?.authenticated) {
      refreshMeta();
      refreshProfile();
    }
  }, [auth?.authenticated, refreshMeta, refreshProfile]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 6000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  async function handleLogout() {
    try {
      await logout();
    } catch {
      // Clear local state either way.
    }
    setAuth({ authenticated: false, email: null });
    setToast(null);
    setTab('dashboard');
  }

  const panelProps: PanelProps = {
    setTab,
    notify,
    meta,
    refreshMeta,
    profile,
    refreshProfile,
  };

  if (auth === null && !loadError) {
    return (
      <div className="min-h-screen bg-paper p-6">
        <div className="mx-auto max-w-md space-y-4">
          <Skeleton className="h-12 w-full rounded-card" />
          <Skeleton className="h-64 w-full rounded-card" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper p-6">
        <div className="w-full max-w-md rounded-card border border-ink/10 bg-white p-8 text-center">
          <h1 className="font-heading text-xl font-semibold text-ink">Admin unavailable</h1>
          <p className="mt-2 text-sm text-ink/80">{loadError}</p>
          <Link to="/" className={`mt-6 ${primaryButton}`}>Back to website</Link>
        </div>
      </div>
    );
  }

  if (!auth?.authenticated) {
    return <LoginView onSuccess={(email) => setAuth({ authenticated: true, email })} profile={profile} />;
  }

  const ActivePanel = {
    dashboard: DashboardPanel,
    stock: StockManagerPanel,
    import: ImportPanel,
    history: HistoryPanel,
    settings: SettingsPanel,
    poster: PosterPanel,
  }[tab];

  return (
    <div className="min-h-screen bg-paper pb-24 text-ink lg:pb-0">
      <header className="no-print border-b border-white/10 bg-pine text-white">
        <div className="mx-auto flex min-h-[68px] w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-input border border-brass/70 bg-white/10">
              <QrCode className="h-5 w-5 text-brass" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate font-heading text-base font-semibold sm:text-lg">
                {profile?.name || 'Pharmacy'} · Admin
              </p>
              <p className="truncate text-xs text-mint">{auth.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle className="hidden text-mint hover:bg-white/10 hover:text-white sm:inline-flex" />
            <ThemeToggle compact className="text-mint hover:bg-white/10 hover:text-white sm:hidden" />
            <Link
              to="/"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-input px-3 text-sm font-semibold text-mint hover:bg-white/10 hover:text-white"
            >
              View site
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-input px-3 text-sm font-semibold text-mint hover:bg-white/10 hover:text-white"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl gap-8 px-4 py-6 sm:px-6 lg:py-10">
        <aside className="no-print hidden w-60 shrink-0 lg:block">
          <nav aria-label="Admin sections" className="sticky top-6 flex flex-col gap-1 rounded-card border border-ink/10 bg-white p-3">
            {ADMIN_TABS.map((item) => {
              const Icon = ICONS[item.id];
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex min-h-[44px] items-center gap-3 rounded-input px-3 text-left text-sm font-semibold transition-colors duration-150 ${
                    active ? 'bg-pine text-white' : 'text-ink/80 hover:bg-mint/60 hover:text-ink'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </aside>

        <main className="min-w-0 flex-1">
          <div className="no-print space-y-4">
            {toast && <FeedbackBanner tone={toast.tone} onDismiss={() => setToast(null)}>{toast.message}</FeedbackBanner>}
            {meta?.publishReminder && (
              <FeedbackBanner tone="warning">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-brass" aria-hidden="true" />
                  <span>
                    <strong>Weekly stock update due.</strong>{' '}
                    {meta.updatedOn
                      ? `Last published ${formatDate(meta.updatedOn)} (${meta.daysSincePublish} days ago).`
                      : 'Stock has not been published yet.'}{' '}
                    Default update day: {meta.updateDay}.
                  </span>
                  <button
                    type="button"
                    onClick={() => setTab('stock')}
                    className="font-semibold text-pine underline"
                  >
                    Update now
                  </button>
                </div>
              </FeedbackBanner>
            )}
          </div>
          <ActivePanel key={tab} {...panelProps} />
        </main>
      </div>

      <nav
        aria-label="Admin mobile navigation"
        className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-white/95 shadow-float backdrop-blur lg:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="grid grid-cols-5">
          {ADMIN_TABS.filter((item) => item.inBottomNav).map((item) => {
            const Icon = ICONS[item.id];
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[60px] flex-col items-center justify-center gap-1 px-1 text-[11px] font-semibold ${
                  active ? 'text-pine' : 'text-ink/65'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                {item.shortLabel}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

function LoginView({ onSuccess, profile }: { onSuccess: (email: string) => void; profile: ShopProfile | null }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const result = await login(email, password);
      onSuccess(result.email);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <div className="border-b-[3px] border-brass bg-pine px-4 py-8 text-white">
        <div className="mx-auto flex max-w-md items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-mint">Administrator access</p>
            <h1 className="mt-2 font-heading text-2xl font-semibold">{profile?.name || 'Pharmacy'} · Admin</h1>
            <p className="mt-1 text-sm text-mint">Update weekly stock, disclosure details and counter QR poster.</p>
          </div>
          <ThemeToggle compact className="shrink-0 text-mint hover:bg-white/10 hover:text-white" />
        </div>
      </div>
      <main className="mx-auto w-full max-w-md px-4 py-10">
        <form onSubmit={submit} className="space-y-5 rounded-card border border-ink/10 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="font-heading text-lg font-semibold">Sign in</h2>
          {error && <FeedbackBanner tone="error">{error}</FeedbackBanner>}
          <Field label="Email" required>
            <TextInput
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              required
              placeholder="admin@example.com"
            />
          </Field>
          <Field label="Password" required>
            <TextInput
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
              placeholder="Enter your password"
            />
          </Field>
          <button type="submit" disabled={submitting} className={`${primaryButton} w-full`}>
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>
          <Link
            to="/"
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-input border border-pine text-sm font-semibold text-pine hover:bg-mint/60"
          >
            Back to public website
          </Link>
        </form>
      </main>
    </div>
  );
}
