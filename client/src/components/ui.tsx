import type { ReactNode } from 'react';
import { AlertCircle, Phone } from 'lucide-react';

export function Container({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 ${className}`}>{children}</div>;
}

export function Section({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`py-14 lg:py-24 ${className}`}>{children}</section>;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  level = 2,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  level?: 1 | 2;
}) {
  const Heading = level === 1 ? 'h1' : 'h2';
  return (
    <div className="mb-8 max-w-2xl">
      {eyebrow && (
        <p className="mb-2 text-sm font-semibold uppercase tracking-[0.14em] text-pine">{eyebrow}</p>
      )}
      <Heading className="font-heading text-xl font-semibold text-ink sm:text-2xl">{title}</Heading>
      {description && <p className="mt-3 text-base text-ink/80">{description}</p>}
    </div>
  );
}

export function StatusBadge({ inStock }: { inStock: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap text-sm font-medium">
      <span
        aria-hidden="true"
        className={`h-2.5 w-2.5 shrink-0 rounded-full ${inStock ? 'bg-pine' : 'bg-danger'}`}
      />
      <span className={inStock ? 'text-pine' : 'text-danger'}>{inStock ? 'In stock' : 'Out of stock'}</span>
    </span>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-input bg-mint/70 ${className}`} />;
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-card border border-danger/30 bg-white p-6">
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" aria-hidden="true" />
        <div>
          <p className="font-heading text-base font-semibold text-ink">Could not load information</p>
          <p className="mt-1 text-sm text-ink/80">{message}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-4 min-h-[44px] rounded-input border border-pine px-4 text-sm font-semibold text-pine transition-colors duration-150 hover:bg-mint/60"
            >
              Try again
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function EmptyStockState({ phone }: { phone?: string }) {
  return (
    <div className="rounded-card border border-ink/10 bg-white p-8 text-center">
      <p className="font-heading text-lg font-semibold text-ink">No medicine found. Call us to check.</p>
      <p className="mx-auto mt-2 max-w-md text-sm text-ink/80">
        Stock is updated weekly. If you cannot find a brand or salt, please call the pharmacy — we can confirm
        current availability directly.
      </p>
      {phone && (
        <a
          href={`tel:${phone.replace(/[^\d+]/g, '')}`}
          className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-input bg-pine px-5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-ink"
        >
          <Phone className="h-4 w-4" aria-hidden="true" />
          Call the pharmacy
        </a>
      )}
    </div>
  );
}

export function DisclosureRow({ label, value, mono = false }: { label: string; value: ReactNode; mono?: boolean }) {
  return (
    <div className="grid gap-1 border-b border-ink/10 py-3 sm:grid-cols-[minmax(180px,38%)_1fr] sm:gap-6 sm:py-4">
      <dt className="text-sm font-medium text-ink/70">{label}</dt>
      <dd className={`text-sm font-semibold text-ink sm:text-base ${mono ? 'tabular' : ''}`}>
        {value || 'Not provided'}
      </dd>
    </div>
  );
}

export const buttonBase =
  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-input px-5 text-sm font-semibold transition-colors duration-150';
export const primaryButton = `${buttonBase} bg-pine text-white hover:bg-ink`;
export const secondaryButton = `${buttonBase} border border-pine text-pine hover:bg-mint/60`;
