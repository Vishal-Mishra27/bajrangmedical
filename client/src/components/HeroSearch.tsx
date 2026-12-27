import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search, X } from 'lucide-react';
import { formatDate, getPublishedStock, type PublishedStockItem } from '../api';
import { useDebouncedValue } from '../hooks';
import { Skeleton, StatusBadge } from './ui';

export default function HeroSearch({ updatedOn }: { updatedOn: string | null }) {
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<PublishedStockItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const debounced = useDebouncedValue(query.trim(), 220);

  useEffect(() => {
    if (debounced.length < 2) {
      setItems([]);
      setTotal(0);
      setLoading(false);
      setError(null);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    getPublishedStock({ q: debounced, limit: 6 }, controller.signal)
      .then((result) => {
        setItems(result.items);
        setTotal(result.total);
        setOpen(true);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : 'Search is unavailable');
        setOpen(true);
        setLoading(false);
      });
    return () => controller.abort();
  }, [debounced, attempt]);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const showPanel = open && debounced.length >= 2;

  return (
    <div ref={wrapperRef} className="relative mt-8 max-w-2xl">
      <label htmlFor="hero-stock-search" className="block text-sm font-semibold text-mint">
        Search medicine availability
      </label>
      <div className="relative mt-2">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-pine"
          aria-hidden="true"
        />
        <input
          id="hero-stock-search"
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="Search by brand or salt (e.g. Paracetamol)"
          autoComplete="off"
          className="min-h-[56px] w-full rounded-input border border-transparent bg-white py-3 pl-12 pr-12 text-base text-ink placeholder:text-ink/50 focus:border-brass"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setQuery('');
              setOpen(false);
            }}
            className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-input text-ink/70 hover:bg-mint/60"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <p className="mt-2 text-sm text-mint">
        Last stock update: <span className="font-semibold text-white">{formatDate(updatedOn)}</span>
      </p>

      {showPanel && (
        <div className="absolute inset-x-0 top-[calc(100%+8px)] z-30 rounded-card border border-ink/10 bg-white p-2 text-ink shadow-float">
          {loading ? (
            <div className="space-y-2 p-3" aria-busy="true" aria-label="Searching stock">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-4/5" />
            </div>
          ) : error ? (
            <div className="p-4">
              <p className="text-sm font-semibold text-danger">Search could not be completed.</p>
              <p className="mt-1 text-sm text-ink/80">{error}</p>
              <button
                type="button"
                onClick={() => setAttempt((n) => n + 1)}
                className="mt-3 min-h-[44px] rounded-input border border-pine px-4 text-sm font-semibold text-pine"
              >
                Try again
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="p-4">
              <p className="font-heading text-base font-semibold">No medicine found. Call us to check.</p>
              <p className="mt-1 text-sm text-ink/80">We can confirm current availability by phone.</p>
            </div>
          ) : (
            <>
              <ul className="divide-y divide-ink/10">
                {items.map((item) => (
                  <li key={`${item.brand}|${item.strength}|${item.form}|${item.pack}`} className="px-3 py-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink">{item.brand}</p>
                        <p className="mt-0.5 text-sm text-ink/75">
                          {[item.salt, item.strength, item.form, item.pack].filter(Boolean).join(' · ')}
                        </p>
                      </div>
                      <StatusBadge inStock={item.inStock} />
                    </div>
                  </li>
                ))}
              </ul>
              <Link
                to={`/stock?q=${encodeURIComponent(debounced)}`}
                onClick={() => setOpen(false)}
                className="mt-1 flex min-h-[44px] items-center justify-between rounded-input bg-mint/50 px-3 text-sm font-semibold text-pine hover:bg-mint"
              >
                <span>{total > items.length ? `View all ${total} results` : 'View on Stock page'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </>
          )}
        </div>
      )}
    </div>
  );
}
