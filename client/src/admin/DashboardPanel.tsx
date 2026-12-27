import { useEffect, useState } from 'react';
import { ArrowRight, CalendarClock, FileSpreadsheet, Pill, QrCode, UploadCloud } from 'lucide-react';
import { ApiError, formatDate } from '../api';
import { listDraftStock, type DraftStockItem } from './api';
import { formatDateTime, type PanelProps } from './shared';

function StatCard({ label, value, note, icon: Icon }: {
  label: string;
  value: string | number;
  note: string;
  icon: typeof Pill;
}) {
  return (
    <div className="rounded-card border border-ink/10 bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-ink/70">{label}</p>
        <Icon className="h-5 w-5 shrink-0 text-pine" aria-hidden="true" />
      </div>
      <p className="mt-3 font-heading text-2xl font-semibold tabular text-ink">{value}</p>
      <p className="mt-1 text-xs text-ink/65">{note}</p>
    </div>
  );
}

export default function DashboardPanel({ setTab, notify, meta, profile }: PanelProps) {
  const [drafts, setDrafts] = useState<DraftStockItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listDraftStock()
      .then((items) => { if (active) setDrafts(items); })
      .catch((err: unknown) => {
        if (!active) return;
        const message = err instanceof ApiError ? err.message : 'Could not load draft stock';
        setError(message);
        notify('error', message);
      });
    return () => { active = false; };
  }, [notify]);

  const outOfStock = drafts?.filter((item) => !item.inStock).length ?? 0;

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-pine">Admin dashboard</p>
        <h1 className="mt-1 font-heading text-2xl font-semibold text-ink">Weekly stock &amp; disclosure</h1>
        <p className="mt-2 max-w-2xl text-sm text-ink/80">
          {profile?.name || 'Your pharmacy'} · Edit your draft list, then publish once a week. Customers only see the
          published version, never exact quantities.
        </p>
      </div>

      {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Draft items" value={drafts ? drafts.length : '—'} note="Editable stock list" icon={Pill} />
        <StatCard label="Marked out of stock" value={drafts ? outOfStock : '—'} note="Expired items also show out of stock" icon={Pill} />
        <StatCard label="Last published" value={formatDate(meta?.updatedOn)} note={meta?.version ? `Version ${meta.version} · ${meta.itemCount} items` : 'No version yet'} icon={CalendarClock} />
        <StatCard label="Weekly update day" value={meta?.updateDay || 'Sunday'} note={meta?.publishReminder ? 'Update due now' : 'Published within last 7 days'} icon={CalendarClock} />
      </div>

      <section className="rounded-card border border-ink/10 bg-white p-6">
        <h2 className="font-heading text-lg font-semibold">Quick actions</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <button type="button" onClick={() => setTab('stock')} className="flex min-h-[64px] items-center justify-between gap-3 rounded-input border border-ink/10 bg-paper p-4 text-left hover:border-pine/50">
            <span className="flex items-center gap-3">
              <Pill className="h-5 w-5 text-pine" aria-hidden="true" />
              <span>
                <span className="block text-sm font-semibold">Manage stock</span>
                <span className="block text-xs text-ink/65">Add, edit, bulk status, publish</span>
              </span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-pine" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => setTab('import')} className="flex min-h-[64px] items-center justify-between gap-3 rounded-input border border-ink/10 bg-paper p-4 text-left hover:border-pine/50">
            <span className="flex items-center gap-3">
              <UploadCloud className="h-5 w-5 text-pine" aria-hidden="true" />
              <span>
                <span className="block text-sm font-semibold">Import CSV / Excel</span>
                <span className="block text-xs text-ink/65">Template, preview, row errors</span>
              </span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-pine" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => setTab('settings')} className="flex min-h-[64px] items-center justify-between gap-3 rounded-input border border-ink/10 bg-paper p-4 text-left hover:border-pine/50">
            <span className="flex items-center gap-3">
              <FileSpreadsheet className="h-5 w-5 text-pine" aria-hidden="true" />
              <span>
                <span className="block text-sm font-semibold">Shop details &amp; pharmacists</span>
                <span className="block text-xs text-ink/65">Licence, address, registration</span>
              </span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-pine" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => setTab('poster')} className="flex min-h-[64px] items-center justify-between gap-3 rounded-input border border-ink/10 bg-paper p-4 text-left hover:border-pine/50">
            <span className="flex items-center gap-3">
              <QrCode className="h-5 w-5 text-pine" aria-hidden="true" />
              <span>
                <span className="block text-sm font-semibold">Counter QR poster</span>
                <span className="block text-xs text-ink/65">Print-ready sheet for the shop</span>
              </span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-pine" aria-hidden="true" />
          </button>
        </div>
      </section>

      <section className="rounded-card border border-ink/10 bg-mint/40 p-6">
        <h2 className="font-heading text-lg font-semibold">How the weekly update works</h2>
        <ol className="mt-4 grid gap-4 sm:grid-cols-3">
          {[
            { step: '1', title: 'Prepare draft', text: 'Add medicines individually or import your billing software CSV / Excel file.' },
            { step: '2', title: 'Check errors', text: 'Invalid rows are reported with row numbers. Only valid rows are imported.' },
            { step: '3', title: 'Publish', text: 'Publish replaces the public stock list and records a dated history version.' },
          ].map((item) => (
            <li key={item.step} className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-pine text-xs font-semibold text-white">{item.step}</span>
              <div>
                <p className="text-sm font-semibold">{item.title}</p>
                <p className="mt-1 text-xs text-ink/75">{item.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-xs text-ink/70">
          Last published at: <span className="font-semibold tabular">{formatDateTime(meta?.updatedOn)}</span>
          {meta?.publishedBy ? ` by ${meta.publishedBy}` : ''}
        </p>
      </section>
    </div>
  );
}
