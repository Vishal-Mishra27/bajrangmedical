import { Printer, QrCode } from 'lucide-react';
import { primaryButton } from '../components/ui';
import { apiUrl } from '../config';
import type { PanelProps } from './shared';

export default function PosterPanel({ profile }: PanelProps) {
  const print = () => window.print();

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-pine">In-shop display</p>
          <h1 className="mt-1 font-heading text-2xl font-semibold">Counter QR poster</h1>
          <p className="mt-1 text-sm text-ink/80">
            Print on A4 and place at the counter. The QR code points to your published site URL.
          </p>
        </div>
        <button type="button" onClick={print} className={primaryButton}>
          <Printer className="h-4 w-4" aria-hidden="true" />
          Print poster
        </button>
      </div>

      <article className="admin-poster mx-auto max-w-[520px] overflow-hidden rounded-card border border-ink/15 bg-white shadow-sm print:max-w-none print:rounded-none print:border-0 print:shadow-none">
        <div className="bg-pine px-8 py-9 text-center text-white">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brass">Licensed retail pharmacy · Uttar Pradesh</p>
          <h2 className="mt-3 font-heading text-2xl font-semibold sm:text-3xl">{profile?.name || 'Pharmacy name'}</h2>
          {profile?.tagline && <p className="mt-2 text-sm text-mint">{profile.tagline}</p>}
        </div>

        <div className="px-8 py-8 text-center">
          <h3 className="font-heading text-lg font-semibold text-ink sm:text-xl">Scan to check medicine availability</h3>
          <p className="mt-2 text-sm text-ink/75">Search by brand or salt. Updated weekly — no online ordering.</p>

          <div className="mx-auto mt-7 inline-block rounded-card border border-brass/60 bg-white p-4 shadow-sm">
            <img
              src={apiUrl('/api/qr')}
              alt="QR code linking to this pharmacy website"
              width={220}
              height={220}
              className="block h-[220px] w-[220px]"
            />
          </div>
          <p className="mt-3 flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-pine">
            <QrCode className="h-4 w-4" aria-hidden="true" />
            Scan with any phone camera
          </p>

          <ol className="mt-8 grid gap-3 text-left text-sm sm:grid-cols-3">
            {[
              { n: '1', text: 'Scan the QR code' },
              { n: '2', text: 'Search brand or salt' },
              { n: '3', text: 'Call us to confirm' },
            ].map((step) => (
              <li key={step.n} className="flex items-start gap-2.5 rounded-input bg-mint/40 p-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-pine text-xs font-semibold text-white">{step.n}</span>
                <span className="font-medium text-ink">{step.text}</span>
              </li>
            ))}
          </ol>

          <div className="mt-8 space-y-1 border-t border-ink/10 pt-6 text-sm text-ink/85">
            {profile?.phone && <p className="font-semibold tabular">Phone: {profile.phone}</p>}
            {profile?.whatsapp && <p className="tabular">WhatsApp: {profile.whatsapp}</p>}
            {profile?.hours && <p>{profile.hours}</p>}
            {profile?.address && <p className="text-xs text-ink/70">{profile.address}</p>}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-4 border-t border-ink/10 pt-5 text-xs text-ink/65">
            <span>No online sale or payment · In-person pharmacy only</span>
          </div>
          <p className="mt-2 text-[11px] text-ink/70">
            Stock is published weekly (default: Sunday) and is indicative only. Prescription medicines require a valid
            prescription. Please verify availability by phone or WhatsApp before visiting.
          </p>
        </div>
      </article>
    </div>
  );
}
