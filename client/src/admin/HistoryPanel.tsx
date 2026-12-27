import { useEffect, useState } from 'react';
import { History } from 'lucide-react';
import { ApiError } from '../api';
import { listSnapshots, type Snapshot } from './api';
import { FeedbackBanner } from './fields';
import { formatDateTime, type PanelProps } from './shared';

export default function HistoryPanel({ notify }: PanelProps) {
  const [snapshots, setSnapshots] = useState<Snapshot[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listSnapshots()
      .then((data) => { if (active) setSnapshots(data); })
      .catch((err: unknown) => {
        if (!active) return;
        const message = err instanceof ApiError ? err.message : 'Could not load publish history';
        setError(message);
        notify('error', message);
      });
    return () => { active = false; };
  }, [notify]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-pine">Audit trail</p>
        <h1 className="mt-1 font-heading text-2xl font-semibold">Publish history</h1>
        <p className="mt-1 text-sm text-ink/80">Each publish records its version, date, administrator and item count.</p>
      </div>

      {error && <FeedbackBanner tone="error">{error}</FeedbackBanner>}

      {snapshots === null && !error && (
        <div className="rounded-card border border-ink/10 bg-white p-8 text-sm text-ink/70">Loading history...</div>
      )}

      {snapshots?.length === 0 && (
        <div className="rounded-card border border-ink/10 bg-white p-8 text-center">
          <History className="mx-auto h-8 w-8 text-pine" aria-hidden="true" />
          <p className="mt-3 font-heading text-base font-semibold">No published versions yet</p>
          <p className="mt-1 text-sm text-ink/75">Publish your draft stock to create the first dated version.</p>
        </div>
      )}

      {snapshots && snapshots.length > 0 && (
        <ul className="space-y-3">
          {snapshots.map((snapshot) => (
            <li key={snapshot.id} className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-ink/10 bg-white p-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-heading text-base font-semibold">Version {snapshot.version}</span>
                  {snapshot.isCurrent && (
                    <span className="rounded-full bg-mint px-2.5 py-0.5 text-xs font-semibold text-pine">Current public list</span>
                  )}
                </div>
                <p className="mt-1 text-sm text-ink/75 tabular">{formatDateTime(snapshot.publishedAt)} (IST)</p>
                <p className="mt-0.5 text-xs text-ink/65">Published by {snapshot.publishedBy}</p>
              </div>
              <span className="rounded-input border border-ink/10 bg-paper px-3 py-2 text-sm font-semibold tabular">
                {snapshot.itemCount} item{snapshot.itemCount === 1 ? '' : 's'}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
