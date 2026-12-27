import { useEffect, useState, type ChangeEvent } from 'react';
import { CheckCircle2, Download, FileSpreadsheet, RefreshCw, UploadCloud } from 'lucide-react';
import { ApiError, formatDate } from '../api';
import { confirmImport, previewImport, publishStock, type ImportConfirmResult, type ImportPreview } from './api';
import { FeedbackBanner, Field } from './fields';
import { primaryButton, secondaryButton } from '../components/ui';
import type { PanelProps } from './shared';
import { apiUrl } from '../config';

type Step = 1 | 2 | 3;

export default function ImportPanel({ setTab, notify, refreshMeta }: PanelProps) {
  const [step, setStep] = useState<Step>(1);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [result, setResult] = useState<ImportConfirmResult | null>(null);
  const [publishedVersion, setPublishedVersion] = useState<number | null>(null);
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && step !== 1 && !busy) setStep(step === 3 ? 2 : 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step, busy]);

  function pickFile(e: ChangeEvent<HTMLInputElement>) {
    setFile(e.target.files?.[0] ?? null);
    setError(null);
  }

  async function handlePreview() {
    if (!file) { setError('Choose a .csv or .xlsx file first.'); return; }
    setBusy(true);
    setError(null);
    try {
      const data = await previewImport(file);
      setPreview(data);
      setStep(2);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Could not read the file';
      setError(message);
      notify('error', message);
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirm() {
    if (!preview || preview.validRows.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const data = await confirmImport(mode, preview.validRows);
      setResult(data);
      setStep(3);
      notify('success', `Imported ${data.upserted} item${data.upserted === 1 ? '' : 's'} into your draft.`);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Could not import rows';
      setError(message);
      notify('error', message);
    } finally {
      setBusy(false);
    }
  }

  async function handlePublish() {
    setBusy(true);
    setError(null);
    try {
      const snapshot = await publishStock();
      setPublishedVersion(snapshot.version);
      refreshMeta();
      notify('success', `Published version ${snapshot.version} with ${snapshot.itemCount} items.`);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Could not publish stock';
      setError(message);
      notify('error', message);
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setStep(1);
    setFile(null);
    setPreview(null);
    setResult(null);
    setPublishedVersion(null);
    setError(null);
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-pine">Bulk update</p>
        <h1 className="mt-1 font-heading text-2xl font-semibold">Import CSV or Excel</h1>
        <p className="mt-1 text-sm text-ink/80">Three steps: Upload → Check → Publish. Maximum file size 5 MB, up to 10,000 rows.</p>
      </div>

      <ol className="grid gap-2 sm:grid-cols-3" aria-label="Import steps">
        {(['Upload', 'Check', 'Publish'] as const).map((label, index) => {
          const n = (index + 1) as Step;
          const active = step === n;
          const done = step > n;
          return (
            <li key={label} className={`flex items-center gap-3 rounded-input border px-4 py-3 text-sm font-semibold ${active ? 'border-pine bg-mint/60 text-pine' : done ? 'border-pine/30 bg-white text-ink' : 'border-ink/10 bg-white text-ink/55'}`}>
              <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs ${active || done ? 'bg-pine text-white' : 'bg-ink/10 text-ink/70'}`}>
                {done ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : n}
              </span>
              {n}. {label}
            </li>
          );
        })}
      </ol>

      {error && <FeedbackBanner tone="error">{error}</FeedbackBanner>}

      {step === 1 && (
        <section className="rounded-card border border-ink/10 bg-white p-6 sm:p-8">
          <h2 className="font-heading text-lg font-semibold">1. Upload your stock file</h2>
          <p className="mt-2 text-sm text-ink/80">
            Use the template or your billing software export. Columns: brand, salt, strength, form, pack, manufacturer,
            quantity, expiry, inStock. Required: brand, strength, form.
          </p>
          <a href={apiUrl('/api/admin/stock/import/template')} download="stock-import-template.csv" className={`${secondaryButton} mt-5`}>
            <Download className="h-4 w-4" aria-hidden="true" />
            Download CSV template
          </a>
          <div className="mt-6 rounded-input border border-dashed border-pine/40 bg-paper p-6 text-center">
            <FileSpreadsheet className="mx-auto h-8 w-8 text-pine" aria-hidden="true" />
            <Field label="Choose .csv or .xlsx file">
              <input
                type="file"
                accept=".csv,.xlsx"
                onChange={pickFile}
                className="mx-auto mt-3 block w-full max-w-sm text-sm text-ink file:mr-3 file:min-h-[44px] file:rounded-input file:border-0 file:bg-pine file:px-4 file:text-sm file:font-semibold file:text-white"
              />
            </Field>
            {file && <p className="mt-3 text-sm font-medium text-ink">Selected: {file.name}</p>}
            <button type="button" disabled={!file || busy} onClick={() => void handlePreview()} className={`${primaryButton} mt-4 disabled:opacity-50`}>
              <UploadCloud className="h-4 w-4" aria-hidden="true" />
              {busy ? 'Reading file...' : 'Upload & check rows'}
            </button>
          </div>
        </section>
      )}

      {step === 2 && preview && (
        <section className="space-y-5 rounded-card border border-ink/10 bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-heading text-lg font-semibold">2. Check rows before importing</h2>
              <p className="mt-1 text-sm text-ink/80">{file?.name} · {preview.totalRows} data rows read</p>
            </div>
            <button type="button" disabled={busy} onClick={reset} className={secondaryButton}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" /> Choose another file
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-input border border-ink/10 bg-paper p-4">
              <p className="text-xs font-medium text-ink/65">Valid rows</p>
              <p className="mt-1 font-heading text-2xl font-semibold tabular text-pine">{preview.validRows.length}</p>
            </div>
            <div className="rounded-input border border-ink/10 bg-paper p-4">
              <p className="text-xs font-medium text-ink/65">Rows with errors</p>
              <p className={`mt-1 font-heading text-2xl font-semibold tabular ${preview.errors.length ? 'text-danger' : 'text-ink'}`}>{preview.errors.length}</p>
            </div>
            <div className="rounded-input border border-ink/10 bg-paper p-4">
              <p className="text-xs font-medium text-ink/65">Preview shown</p>
              <p className="mt-1 font-heading text-2xl font-semibold tabular text-ink">{preview.preview.length}</p>
            </div>
          </div>

          {preview.errors.length > 0 && (
            <div className="rounded-input border border-danger/30 bg-error-soft p-4">
              <p className="text-sm font-semibold text-danger">Fix these rows or continue with valid rows only:</p>
              <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto text-xs text-danger">
                {preview.errors.map((err, i) => (
                  <li key={`${err.row}-${i}`}>Row {err.row}: {err.message}</li>
                ))}
              </ul>
            </div>
          )}

          {preview.preview.length > 0 && (
            <div className="overflow-x-auto rounded-input border border-ink/10">
              <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                <thead className="bg-paper text-ink/70">
                  <tr>
                    <th className="px-3 py-2">Row</th>
                    <th className="px-3 py-2">Brand</th>
                    <th className="px-3 py-2">Salt</th>
                    <th className="px-3 py-2">Strength / Form</th>
                    <th className="px-3 py-2">Pack</th>
                    <th className="px-3 py-2">Qty</th>
                    <th className="px-3 py-2">Expiry</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.preview.map((row) => (
                    <tr key={row.row} className="border-t border-ink/10">
                      <td className="px-3 py-2 tabular text-ink/70">{row.row}</td>
                      <td className="px-3 py-2 font-semibold">{row.brand}</td>
                      <td className="px-3 py-2">{row.salt || '—'}</td>
                      <td className="px-3 py-2">{row.strength} · {row.form}</td>
                      <td className="px-3 py-2">{row.pack || '—'}</td>
                      <td className="px-3 py-2 tabular">{row.quantity}</td>
                      <td className="px-3 py-2 tabular">{row.expiry || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {preview.validRows.length > 0 ? (
            <div className="space-y-4 border-t border-ink/10 pt-5">
              <fieldset>
                <legend className="mb-2 text-sm font-semibold text-ink">Import mode</legend>
                <div className="flex flex-wrap gap-4">
                  {(['merge', 'replace'] as const).map((option) => (
                    <label key={option} className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-sm">
                      <input type="radio" name="import-mode" checked={mode === option} onChange={() => setMode(option)} className="h-5 w-5 accent-pine" />
                      <span>
                        <strong className="capitalize">{option}</strong>
                        <span className="ml-1 text-xs text-ink/70">
                          {option === 'merge' ? 'add or update matching items' : 'clear draft first, then import'}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="flex flex-wrap gap-3">
                <button type="button" disabled={busy} onClick={() => void handleConfirm()} className={`${primaryButton} disabled:opacity-50`}>
                  {busy ? 'Importing...' : `Confirm ${preview.validRows.length} valid row${preview.validRows.length === 1 ? '' : 's'}`}
                </button>
                <button type="button" disabled={busy} onClick={() => setStep(1)} className={secondaryButton}>Back</button>
              </div>
              <p className="text-xs text-ink/65">Imported rows go to your private draft. Nothing is public until you publish.</p>
            </div>
          ) : (
            <FeedbackBanner tone="error">No valid rows found. Download the template and correct your file.</FeedbackBanner>
          )}
        </section>
      )}

      {step === 3 && result && (
        <section className="rounded-card border border-ink/10 bg-white p-6 sm:p-8">
          <div className="flex items-center gap-3 text-pine">
            <CheckCircle2 className="h-7 w-7 shrink-0" aria-hidden="true" />
            <h2 className="font-heading text-lg font-semibold">3. Ready to publish</h2>
          </div>
          <p className="mt-3 text-sm text-ink/80">
            {result.upserted} item{result.upserted === 1 ? '' : 's'} added to the draft in <strong>{result.mode}</strong> mode.
            {preview?.errors.length ? ` ${preview.errors.length} invalid row${preview.errors.length === 1 ? ' was' : 's were'} skipped.` : ''}
          </p>
          {publishedVersion !== null ? (
            <FeedbackBanner tone="success">Published version {publishedVersion}. Customers now see the updated stock list.</FeedbackBanner>
          ) : (
            <p className="mt-2 text-sm text-ink/70">Publish to make this stock visible to customers.</p>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            {publishedVersion === null && (
              <button type="button" disabled={busy} onClick={() => void handlePublish()} className={`${primaryButton} disabled:opacity-50`}>
                {busy ? 'Publishing...' : 'Publish now'}
              </button>
            )}
            <button type="button" onClick={() => setTab('stock')} className={secondaryButton}>Review draft stock</button>
            <button type="button" onClick={reset} className={secondaryButton}>Import another file</button>
          </div>
          {publishedVersion !== null && (
            <p className="mt-4 text-xs text-ink/65">Published on {formatDate(new Date().toISOString())}</p>
          )}
        </section>
      )}
    </div>
  );
}
