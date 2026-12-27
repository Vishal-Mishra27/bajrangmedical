import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Download, RotateCcw, Search, X } from 'lucide-react';
import { formatDate, getPublishedStock, type StockResult } from '../api';
import { usePublicData } from '../components/Layout';
import {
  Container,
  EmptyStockState,
  ErrorState,
  Skeleton,
  StatusBadge,
  secondaryButton,
} from '../components/ui';
import { useDebouncedValue, useDocumentMeta } from '../hooks';
import { apiUrl } from '../config';

const PAGE_SIZE = 20;

export default function StockPage() {
  const { profile, meta } = usePublicData();
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [form, setForm] = useState(searchParams.get('form') ?? '');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<StockResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const debouncedQuery = useDebouncedValue(query.trim(), 220);

  useDocumentMeta(
    'Medicine Stock Availability',
    'Search weekly published medicine stock by brand or salt, with strength, form, pack, manufacturer and availability.',
  );

  useEffect(() => {
    setPage(1);
    const next = new URLSearchParams();
    if (debouncedQuery) next.set('q', debouncedQuery);
    if (form) next.set('form', form);
    setSearchParams(next, { replace: true });
  }, [debouncedQuery, form, setSearchParams]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    getPublishedStock({ q: debouncedQuery, form, page, limit: PAGE_SIZE }, controller.signal)
      .then((data) => {
        setResult(data);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : 'Stock could not be loaded');
        setLoading(false);
      });
    return () => controller.abort();
  }, [debouncedQuery, form, page, attempt]);

  const forms = result?.forms?.length ? result.forms : meta?.forms ?? [];
  const updatedOn = result?.updatedOn ?? meta?.updatedOn ?? null;
  const total = result?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const hasFilters = Boolean(query || form);

  const resetFilters = () => {
    setQuery('');
    setForm('');
    setPage(1);
  };

  return (
    <>
      <section className="border-b border-ink/10 bg-pine pb-10 pt-12 text-white lg:pb-12 lg:pt-16">
        <Container>
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-mint">Weekly stock</p>
          <h1 className="mt-2 font-heading text-2xl font-semibold lg:text-3xl">Medicine availability</h1>
          <p className="mt-3 max-w-2xl text-base text-mint">
            Search by brand name or salt/composition. Stock is published weekly, not in real time — please call to
            confirm before visiting. Exact quantity is not published online.
          </p>
          <p className="mt-4 text-sm text-mint">
            Updated on: <span className="font-semibold text-white">{formatDate(updatedOn)}</span>
            {result?.version ? <span className="tabular"> · Version {result.version}</span> : ''}
            {result ? <span> · {result.total} matching items</span> : ''}
          </p>
        </Container>
      </section>

      <div className="sticky top-0 z-20 border-b border-ink/10 bg-paper/95 backdrop-blur">
        <Container className="py-4">
          <div className="grid gap-3 sm:grid-cols-[1fr_190px_auto]">
            <div className="relative">
              <label htmlFor="stock-search" className="sr-only">
                Search by brand or salt
              </label>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-pine"
                aria-hidden="true"
              />
              <input
                id="stock-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search brand or salt..."
                autoComplete="off"
                className="min-h-[46px] w-full rounded-input border border-ink/20 bg-white py-2 pl-11 pr-10 text-base text-ink placeholder:text-ink/50 focus:border-pine"
              />
              {query && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setQuery('')}
                  className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-input text-ink/70 hover:bg-mint/60"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div>
              <label htmlFor="stock-form" className="sr-only">
                Filter by form
              </label>
              <select
                id="stock-form"
                value={form}
                onChange={(e) => setForm(e.target.value)}
                className="min-h-[46px] w-full rounded-input border border-ink/20 bg-white px-3 text-base text-ink focus:border-pine"
              >
                <option value="">All forms</option>
                {forms.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-2">
              <a href={apiUrl('/api/stock/pdf')} download="medicine-stock.pdf" className={`${secondaryButton} flex-1 sm:flex-none`}>
                <Download className="h-4 w-4" aria-hidden="true" />
                PDF
              </a>
              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  aria-label="Reset filters"
                  title="Reset filters"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-input border border-ink/20 text-pine hover:bg-mint/60"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span className="sr-only">Reset filters</span>
                </button>
              )}
            </div>
          </div>
        </Container>
      </div>

      <Container className="py-8 lg:py-12">
        {error ? (
          <ErrorState message={error} onRetry={() => setAttempt((n) => n + 1)} />
        ) : loading ? (
          <div className="space-y-4" aria-busy="true" aria-label="Loading stock">
            <Skeleton className="hidden h-12 w-full rounded-input sm:block" />
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-20 w-full rounded-card" />
            ))}
          </div>
        ) : !result || result.items.length === 0 ? (
          <EmptyStockState phone={profile?.phone} />
        ) : (
          <>
            {/* Mobile cards (<640px) */}
            <div className="space-y-3 sm:hidden">
              {result.items.map((item) => (
                <article
                  key={`${item.brand}|${item.strength}|${item.form}|${item.pack}`}
                  className="rounded-card border border-ink/10 bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="text-base font-semibold text-ink">{item.brand}</h2>
                      {item.salt && <p className="mt-0.5 text-sm text-ink/75">{item.salt}</p>}
                    </div>
                    <StatusBadge inStock={item.inStock} />
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-ink/10 pt-3 text-sm">
                    <div>
                      <dt className="text-ink/70">Strength</dt>
                      <dd className="font-medium text-ink">{item.strength || '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-ink/70">Form</dt>
                      <dd className="font-medium text-ink">{item.form || '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-ink/70">Pack</dt>
                      <dd className="font-medium text-ink">{item.pack || '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-ink/70">Manufacturer</dt>
                      <dd className="font-medium text-ink">{item.manufacturer || '—'}</dd>
                    </div>
                  </dl>
                </article>
              ))}
            </div>

            {/* Tablet and desktop table (>=640px) */}
            <div className="hidden overflow-hidden rounded-card border border-ink/10 bg-white sm:block">
              <div className="max-h-[68vh] overflow-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead className="sticky top-0 z-10 bg-mint text-ink">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-semibold">Brand</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Salt / Composition</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Strength</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Form</th>
                      <th scope="col" className="hidden px-4 py-3 font-semibold lg:table-cell">Pack</th>
                      <th scope="col" className="hidden px-4 py-3 font-semibold lg:table-cell">Manufacturer</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Availability</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink/10">
                    {result.items.map((item) => (
                      <tr key={`${item.brand}|${item.strength}|${item.form}|${item.pack}`} className="hover:bg-paper">
                        <td className="px-4 py-3 font-semibold text-ink">{item.brand}</td>
                        <td className="px-4 py-3 text-ink/80">{item.salt || '—'}</td>
                        <td className="px-4 py-3 text-ink/80">{item.strength || '—'}</td>
                        <td className="px-4 py-3 text-ink/80">{item.form || '—'}</td>
                        <td className="hidden px-4 py-3 text-ink/80 lg:table-cell">{item.pack || '—'}</td>
                        <td className="hidden px-4 py-3 text-ink/80 lg:table-cell">{item.manufacturer || '—'}</td>
                        <td className="px-4 py-3"><StatusBadge inStock={item.inStock} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {pages > 1 && (
              <nav aria-label="Stock pagination" className="mt-6 flex items-center justify-between gap-4">
                <p className="text-sm text-ink/75">
                  Page {page} of {pages}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-input border border-pine px-3 text-sm font-semibold text-pine disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= pages}
                    onClick={() => setPage((p) => Math.min(pages, p + 1))}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-input border border-pine px-3 text-sm font-semibold text-pine disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </nav>
            )}

            <p className="mt-6 text-sm text-ink/70">
              Availability is indicative only. Call the pharmacy to confirm a specific brand, strength and pack
              before visiting. Prescription medicines require a valid prescription.
            </p>
          </>
        )}
      </Container>
    </>
  );
}
