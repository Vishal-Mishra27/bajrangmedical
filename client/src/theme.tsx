import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Palette } from 'lucide-react';

export type Theme = 'pine' | 'saffron';

const STORAGE_KEY = 'pharmacy-theme';
const THEME_COLOR: Record<Theme, string> = {
  pine: '#0E4F42',
  saffron: '#4D2B11',
};

function isTheme(value: unknown): value is Theme {
  return value === 'pine' || value === 'saffron';
}

/** URL ?theme= preview overrides saved preference; default is the original Pine & Brass theme. */
export function readInitialTheme(): Theme {
  if (typeof window === 'undefined') return 'pine';
  const query = new URLSearchParams(window.location.search).get('theme');
  if (isTheme(query)) return query;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (isTheme(saved)) return saved;
  } catch {
    // Storage may be unavailable (private mode / disabled cookies).
  }
  return 'pine';
}

function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  if (theme === 'saffron') root.dataset.theme = 'saffron';
  else delete root.dataset.theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme]);
}

interface ThemeContextValue {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(readInitialTheme);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && isTheme(event.newValue)) setThemeState(event.newValue);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors; the theme still applies for this session.
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'pine' ? 'saffron' : 'pine');
  }, [theme, setTheme]);

  const value = useMemo(() => ({ theme, setTheme, toggleTheme }), [theme, setTheme, toggleTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}

export function ThemeToggle({
  className = '',
  compact = false,
  onAfterToggle,
}: {
  className?: string;
  compact?: boolean;
  onAfterToggle?: () => void;
}) {
  const { theme, toggleTheme } = useTheme();
  const nextLabel = theme === 'pine' ? 'Saffron' : 'Pine';
  const label = `Switch to ${nextLabel} color theme`;

  return (
    <button
      type="button"
      onClick={() => {
        toggleTheme();
        onAfterToggle?.();
      }}
      aria-label={label}
      title={label}
      className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-input px-3 text-sm font-semibold transition-colors duration-150 ${
        compact ? 'h-11 w-11 px-0' : ''
      } ${className}`}
    >
      <Palette className="h-4 w-4 shrink-0" aria-hidden="true" />
      {!compact && <span>{nextLabel} theme</span>}
    </button>
  );
}
