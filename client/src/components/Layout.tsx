import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Clock3,
  Cross,
  ExternalLink,
  Menu,
  MessageCircle,
  Phone,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  getDevStatus,
  getPharmacists,
  getProfile,
  getStockMeta,
  telLink,
  whatsappLink,
  type DevStatus,
  type Pharmacist,
  type ShopProfile,
  type StockMeta,
} from '../api';
import { Container, Skeleton } from './ui';
import { ThemeToggle } from '../theme';
import { apiUrl, assetUrl } from '../config';

export const OFFICIAL_LINKS = [
  { label: 'UPFSDA', url: 'https://upfsda.up.gov.in/', note: 'Uttar Pradesh Food Safety & Drug Administration' },
  { label: 'CDSCO', url: 'https://cdsco.gov.in/', note: 'Central Drugs Standard Control Organisation' },
  { label: 'PCI', url: 'https://www.pci.nic.in/', note: 'Pharmacy Council of India' },
  { label: 'UPPC', url: 'https://uppc.up.gov.in/', note: 'Uttar Pradesh Pharmacy Council' },
  { label: 'NPPA', url: 'https://nppa.gov.in/', note: 'National Pharmaceutical Pricing Authority' },
  { label: 'State Drug Portal', url: 'https://upfsda.up.gov.in/', note: 'Uttar Pradesh drug licensing portal' },
] as const;

export const NAV_LINKS: Array<{ to: string; label: string; end?: boolean }> = [
  { to: '/', label: 'Home', end: true },
  { to: '/disclosure', label: 'Disclosure' },
  { to: '/stock', label: 'Stock' },
  { to: '/acts-rules', label: 'Acts & Rules' },
  { to: '/awareness', label: 'Awareness' },
] as const;

export interface PublicData {
  profile: ShopProfile | null;
  pharmacists: Pharmacist[];
  meta: StockMeta | null;
  devStatus: DevStatus | null;
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

const PublicDataContext = createContext<PublicData | null>(null);

export function usePublicData(): PublicData {
  const ctx = useContext(PublicDataContext);
  if (!ctx) throw new Error('usePublicData must be used inside Layout');
  return ctx;
}

export function PublicDataProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<ShopProfile | null>(null);
  const [pharmacists, setPharmacists] = useState<Pharmacist[]>([]);
  const [meta, setMeta] = useState<StockMeta | null>(null);
  const [devStatus, setDevStatus] = useState<DevStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const refresh = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    Promise.all([
      getProfile(controller.signal),
      getPharmacists(controller.signal),
      getStockMeta(controller.signal),
      getDevStatus(controller.signal),
    ])
      .then(([p, ph, m, d]) => {
        setProfile(p);
        setPharmacists(ph);
        setMeta(m);
        setDevStatus(d);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : 'Could not load site information');
        setLoading(false);
      });
    return () => controller.abort();
  }, [attempt]);

  const value = useMemo<PublicData>(
    () => ({ profile, pharmacists, meta, devStatus, loading, error, refresh }),
    [profile, pharmacists, meta, devStatus, loading, error, refresh],
  );

  return <PublicDataContext.Provider value={value}>{children}</PublicDataContext.Provider>;
}

function ShopLogo({ profile }: { profile: ShopProfile | null }) {
  const logo = profile?.logo;
  const validLogo = Boolean(logo && (logo.startsWith('/') || logo.startsWith('http')));
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-input border border-brass/70 bg-white/10">
      {validLogo ? (
        <img src={assetUrl(logo ?? '')} alt="" className="h-full w-full rounded-[9px] object-contain" />
      ) : (
        <Cross className="h-5 w-5 text-brass" aria-hidden="true" strokeWidth={2.2} />
      )}
    </span>
  );
}

function Header({ profile }: { profile: ShopProfile | null }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex min-h-[44px] items-center rounded-input px-3 text-sm font-semibold transition-colors duration-150 ${
      isActive ? 'bg-white/15 text-white' : 'text-mint hover:bg-white/10 hover:text-white'
    }`;

  return (
    <header className="no-print bg-pine text-white">
      <Container className="flex min-h-[68px] items-center justify-between gap-4">
        <Link to="/" className="flex min-h-[44px] items-center gap-3 rounded-input">
          <ShopLogo profile={profile} />
          <span className="flex flex-col">
            <span className="font-heading text-base font-semibold leading-tight sm:text-lg">
              {profile?.name || 'Retail Pharmacy'}
            </span>
            <span className="text-xs text-mint">Licensed pharmacy · Uttar Pradesh</span>
          </span>
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className={navClass}>
              {link.label}
            </NavLink>
          ))}
          <NavLink to="/admin" className={navClass}>
            Admin
          </NavLink>
          <ThemeToggle className={`${navClass} text-mint`} />
        </nav>

        <div className="flex items-center gap-1 lg:hidden">
          <ThemeToggle compact className="text-mint hover:bg-white/10 hover:text-white" />
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-input text-white hover:bg-white/10"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </Container>

      {menuOpen && (
        <div id="mobile-navigation" className="border-t border-white/15 bg-pine lg:hidden">
          <Container className="flex flex-col gap-1 py-3">
            {NAV_LINKS.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.end} className={navClass}>
                {link.label}
              </NavLink>
            ))}
            <NavLink to="/admin" className={navClass}>
              Admin
            </NavLink>
            <ThemeToggle className={`${navClass} text-mint`} onAfterToggle={() => setMenuOpen(false)} />
          </Container>
        </div>
      )}
    </header>
  );
}

function Footer({ profile }: { profile: ShopProfile | null }) {
  return (
    <footer className="no-print border-t border-ink/10 bg-pine pb-24 text-white sm:pb-0">
      <Container className="py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1.1fr]">
          <div>
            <div className="flex items-center gap-3">
              <ShopLogo profile={profile} />
              <div>
                <p className="font-heading text-lg font-semibold">{profile?.name || 'Retail Pharmacy'}</p>
                <p className="text-sm text-mint">{profile?.tagline || 'Licensed retail pharmacy'}</p>
              </div>
            </div>
            {profile?.address && <p className="mt-5 text-sm text-mint/90">{profile.address}</p>}
            <div className="mt-5 space-y-2 text-sm text-mint">
              {profile?.phone && (
                <a href={telLink(profile.phone)} className="inline-flex min-h-[44px] items-center gap-2 hover:text-white">
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  <span className="tabular">{profile.phone}</span>
                </a>
              )}
              {profile?.hours && (
                <p className="flex items-start gap-2">
                  <Clock3 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{profile.hours}</span>
                </p>
              )}
            </div>
          </div>

          <div>
            <h2 className="font-heading text-base font-semibold">This website</h2>
            <ul className="mt-4 space-y-1">
              {[...NAV_LINKS, { to: '/privacy', label: 'Privacy policy' }, { to: '/terms', label: 'Terms of use' }].map(
                (link) => (
                  <li key={link.to}>
                    <Link
                      to={link.to}
                      className="inline-flex min-h-[44px] items-center text-sm text-mint hover:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ),
              )}
            </ul>
          </div>

          <div>
            <h2 className="font-heading text-base font-semibold">Official portals</h2>
            <ul className="mt-4 grid gap-x-4 sm:grid-cols-2 lg:grid-cols-1">
              {OFFICIAL_LINKS.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-1.5 text-sm text-mint hover:text-white"
                  >
                    {link.label}
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start gap-6 border-t border-white/15 pt-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="rounded-input bg-white p-2">
              <img
                src={apiUrl('/api/qr')}
                alt="QR code linking to this pharmacy website"
                width={76}
                height={76}
                className="block h-[76px] w-[76px]"
                loading="lazy"
              />
            </div>
            <div>
              <p className="font-heading text-sm font-semibold">Scan for this site</p>
              <p className="mt-1 text-xs text-mint">Open the website on your phone to check stock.</p>
            </div>
          </div>
          <p className="flex items-center gap-2 text-xs text-mint">
            <ShieldCheck className="h-4 w-4 shrink-0 text-brass" aria-hidden="true" />
            No online sale or payment · In-person pharmacy only
          </p>
        </div>
      </Container>
    </footer>
  );
}

function MobileActionBar({ profile }: { profile: ShopProfile | null }) {
  if (!profile?.phone && !profile?.whatsapp) return null;
  return (
    <div
      className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-white/95 shadow-float backdrop-blur sm:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="grid grid-cols-2 gap-3 px-4 py-2">
        {profile.phone && (
          <a
            href={telLink(profile.phone)}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-input bg-pine text-sm font-semibold text-white"
          >
            <Phone className="h-4 w-4" aria-hidden="true" />
            Call
          </a>
        )}
        {profile.whatsapp && (
          <a
            href={whatsappLink(profile.whatsapp)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-input border border-pine text-sm font-semibold text-pine"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            WhatsApp
          </a>
        )}
      </div>
    </div>
  );
}

function DevBanner({ devStatus }: { devStatus: DevStatus | null }) {
  if (!devStatus?.devPreview) return null;
  return (
    <div className="no-print border-b border-brass/40 bg-callout text-ink">
      {/* <Container className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-xs sm:text-sm">
        <span className="rounded-input bg-ink px-2 py-0.5 font-semibold text-white">Development preview</span>
        <span>
          Business details and stock are sample content only. Replace all placeholders before launch.
        </span>
        {devStatus.memoryStore && <span className="text-ink/70">(Temporary in-memory store)</span>}
      </Container> */}
    </div>
  );
}

export default function Layout({ children }: { children: ReactNode }) {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <PublicDataProvider>
      <div className="flex min-h-screen flex-col bg-paper text-ink">
        <a
          href="#main-content"
          className="no-print sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-input focus:bg-white focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-pine"
        >
          Skip to content
        </a>
        <SiteFrame>{children}</SiteFrame>
      </div>
    </PublicDataProvider>
  );
}

function SiteFrame({ children }: { children: ReactNode }) {
  const { profile, devStatus, loading, error, refresh } = usePublicData();

  if (loading && !profile) {
    return (
      <>
        <div className="h-[68px] bg-pine" />
        <Container className="flex-1 py-14">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="mt-4 h-5 w-80 max-w-full" />
          <Skeleton className="mt-8 h-40 w-full rounded-card" />
        </Container>
      </>
    );
  }

  if (error && !profile) {
    return (
      <>
        <header className="bg-pine text-white">
          <Container className="flex min-h-[68px] items-center font-heading text-lg font-semibold">
            Retail Pharmacy
          </Container>
        </header>
        <main id="main-content" className="flex-1 py-14">
          <Container>
            <h1 className="font-heading text-2xl font-semibold">Unable to load site details</h1>
            <p className="mt-3 text-sm text-ink/80">{error}</p>
            <button
              type="button"
              onClick={refresh}
              className="mt-5 inline-flex min-h-[44px] items-center rounded-input bg-pine px-5 text-sm font-semibold text-white"
            >
              Try again
            </button>
          </Container>
        </main>
      </>
    );
  }

  return (
    <>
      <DevBanner devStatus={devStatus} />
      <Header profile={profile} />
      <main id="main-content" className="flex-1 pb-24 sm:pb-0">
        {children}
      </main>
      <Footer profile={profile} />
      <MobileActionBar profile={profile} />
    </>
  );
}
