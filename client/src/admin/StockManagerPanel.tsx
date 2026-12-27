import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Pencil, Plus, Search, Trash2, UploadCloud, X } from 'lucide-react';
import { ApiError, formatDate } from '../api';
import { bulkStatus, createDraft, deleteDraft, listDraftStock, publishStock, updateDraft, type DraftStockInput, type DraftStockItem } from './api';
import { Checkbox, CheckboxTile, FeedbackBanner, Field, Select, TextInput } from './fields';
import { isExpired, type PanelProps } from './shared';
import { buttonBase, primaryButton, secondaryButton, StatusBadge } from '../components/ui';

const PAGE_SIZE = 25;
const EMPTY_FORM: DraftStockInput = {
  brand: '',
  salt: '',
  strength: '',
  form: '',
  pack: '',
  manufacturer: '',
  quantity: 0,
  expiry: '',
  inStock: true,
};

export default function StockManagerPanel({ setTab, notify, meta, refreshMeta }: PanelProps) {
  const [items, setItems] = useState<DraftStockItem[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'in' | 'out'>('all');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const [editor, setEditor] = useState<{ id?: string; form: DraftStockInput } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const data = await listDraftStock();
      setItems(data);
      setSelected((prev) => new Set([...prev].filter((id) => data.some((item) => item.id === id))));
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Could not load draft stock';
      setLoadError(message);
      notify('error', message);
    }
  }, [notify]);

  useEffect(() => { void load(); }, [load]);

  const effectiveInStock = (item: DraftStockItem) => item.inStock && !isExpired(item.expiry);

  const filtered = useMemo(() => {
    if (!items) return [];
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter === 'in' && !effectiveInStock(item)) return false;
      if (statusFilter === 'out' && effectiveInStock(item)) return false;
      if (!q) return true;
      return [item.brand, item.salt, item.strength, item.form, item.pack, item.manufacturer]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [items, query, statusFilter]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  useEffect(() => { if (page > pages) setPage(pages); }, [page, pages]);
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const visibleIds = visible.map((item) => item.id);
  const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selected.has(id));

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  function toggleSelectAll() {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) visibleIds.forEach((id) => next.delete(id));
      else visibleIds.forEach((id) => next.add(id));
      return next;
    });
  }

  async function handleBulk(inStock: boolean) {
    if (!selected.size) return;
    setBusy(true);
    try {
      const result = await bulkStatus([...selected], inStock);
      notify('success', `Updated ${result.updated} item${result.updated === 1 ? '' : 's'} to ${inStock ? 'in stock' : 'out of stock'}.`);
      setSelected(new Set());
      await load();
    } catch (err) {
      notify('error', err instanceof ApiError ? err.message : 'Could not update items');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(item: DraftStockItem) {
    if (!window.confirm(`Delete "${item.brand} ${item.strength}" from the draft list?`)) return;
    setBusy(true);
    try {
      await deleteDraft(item.id);
      notify('success', 'Draft item deleted.');
      await load();
    } catch (err) {
      notify('error', err instanceof ApiError ? err.message : 'Could not delete item');
    } finally {
      setBusy(false);
    }
  }

  function openAdd() {
    setFormError(null);
    setEditor({ form: { ...EMPTY_FORM } });
  }

  function openEdit(item: DraftStockItem) {
    setFormError(null);
    const { id: _id, ...rest } = item;
    setEditor({ id: item.id, form: { ...rest } });
  }

  useEffect(() => {
    if (!editor) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setEditor(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editor]);

  async function submitEditor(e: FormEvent) {
    e.preventDefault();
    if (!editor) return;
    setFormError(null);
    setSaving(true);
    try {
      const payload: DraftStockInput = {
        ...editor.form,
        brand: editor.form.brand.trim(),
        salt: editor.form.salt.trim(),
        strength: editor.form.strength.trim(),
        form: editor.form.form.trim(),
        pack: editor.form.pack.trim(),
        manufacturer: editor.form.manufacturer.trim(),
        expiry: editor.form.expiry.trim(),
        quantity: Number(editor.form.quantity) || 0,
      };
      if (!payload.brand || !payload.strength || !payload.form) {
        setFormError('Brand, strength and form are required.');
        return;
      }
      if (editor.id) await updateDraft(editor.id, payload);
      else await createDraft(payload);
      notify('success', editor.id ? 'Medicine updated.' : 'Medicine added to draft.');
      setEditor(null);
      await load();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Could not save medicine');
    } finally {
      setSaving(false);
    }
  }

  async function handlePublish() {
    setPublishing(true);
    try {
      const snapshot = await publishStock();
      setPublishOpen(false);
      notify('success', `Published version ${snapshot.version} with ${snapshot.itemCount} items on ${formatDate(snapshot.publishedAt)}.`);
      refreshMeta();
    } catch (err) {
      notify('error', err instanceof ApiError ? err.message : 'Could not publish stock');
    } finally {
      setPublishing(false);
    }
  }

  const outOfStockCount = items?.filter((item) => !effectiveInStock(item)).length ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-pine">Draft stock</p>
          <h1 className="mt-1 font-heading text-2xl font-semibold">Manage medicines</h1>
          <p className="mt-1 text-sm text-ink/80">
            {items ? `${items.length} draft items · ${outOfStockCount} out of stock` : 'Loading draft stock...'} ·
            Last published: <span className="font-semibold">{formatDate(meta?.updatedOn)}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setTab('import')} className={secondaryButton}>
            <UploadCloud className="h-4 w-4" aria-hidden="true" />
            Import file
          </button>
          <button type="button" onClick={openAdd} className={secondaryButton}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add medicine
          </button>
          <button
            type="button"
            disabled={!items?.length}
            onClick={() => setPublishOpen(true)}
            className={`${primaryButton} disabled:opacity-50`}
          >
            Publish update
          </button>
        </div>
      </div>

      {loadError && <FeedbackBanner tone="error">{loadError}</FeedbackBanner>}

      <div className="rounded-card border border-ink/10 bg-white p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
          <label className="relative block">
            <span className="sr-only">Search draft stock</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/50" aria-hidden="true" />
            <TextInput
              type="search"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setPage(1); }}
              placeholder="Search brand, salt, strength..."
              className="pl-10"
            />
          </label>
          <Select
            aria-label="Filter by availability"
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value as 'all' | 'in' | 'out'); setPage(1); }}
          >
            <option value="all">All availability</option>
            <option value="in">In stock</option>
            <option value="out">Out of stock</option>
          </Select>
        </div>

        {selected.size > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-input bg-mint/60 px-3 py-2">
            <span className="text-sm font-semibold text-ink">{selected.size} selected</span>
            <button type="button" disabled={busy} onClick={() => void handleBulk(true)} className={`${buttonBase} min-h-[44px] bg-pine px-3 text-xs disabled:opacity-50`}>
              Mark in stock
            </button>
            <button type="button" disabled={busy} onClick={() => void handleBulk(false)} className={`${buttonBase} min-h-[44px] border border-ink/25 bg-white px-3 text-xs disabled:opacity-50`}>
              Mark out of stock
            </button>
            <button type="button" onClick={() => setSelected(new Set())} className="inline-flex min-h-[44px] items-center px-2 text-xs font-semibold text-pine underline">
              Clear
            </button>
          </div>
        )}

        {items && items.length > 0 && (
          <>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-ink/70">
              <Checkbox label="Select all on this page" checked={allVisibleSelected} onChange={toggleSelectAll} />
              <span>Showing {filtered.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}</span>
            </div>

            {filtered.length === 0 ? (
              <p className="mt-4 rounded-input border border-ink/10 bg-paper p-6 text-center text-sm text-ink/75">
                No draft medicines match your search.
              </p>
            ) : (
              <>
                <div className="mt-3 hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                    <thead className="border-b border-ink/15 bg-paper text-xs uppercase tracking-wide text-ink/70">
                      <tr>
                        <th className="w-10 px-2 py-3"><span className="sr-only">Select</span></th>
                        <th className="px-3 py-3">Brand</th>
                        <th className="px-3 py-3">Salt / Composition</th>
                        <th className="px-3 py-3">Strength</th>
                        <th className="px-3 py-3">Form / Pack</th>
                        <th className="px-3 py-3">Qty (admin only)</th>
                        <th className="px-3 py-3">Expiry</th>
                        <th className="px-3 py-3">Availability</th>
                        <th className="px-3 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visible.map((item) => {
                        const expired = isExpired(item.expiry);
                        return (
                          <tr key={item.id} className="border-b border-ink/10 last:border-0">
                            <td className="px-2 py-1">
                              <CheckboxTile label={`Select ${item.brand}`} checked={selected.has(item.id)} onChange={() => toggleSelect(item.id)} />
                            </td>
                            <td className="px-3 py-3 font-semibold">{item.brand}</td>
                            <td className="px-3 py-3 text-ink/80">{item.salt || '—'}</td>
                            <td className="px-3 py-3 tabular">{item.strength}</td>
                            <td className="px-3 py-3">{item.form}{item.pack ? ` · ${item.pack}` : ''}</td>
                            <td className="px-3 py-3 tabular">{item.quantity}</td>
                            <td className="px-3 py-3 tabular">{item.expiry || '—'}</td>
                            <td className="px-3 py-3">
                              <StatusBadge inStock={effectiveInStock(item)} />
                              {expired && <p className="mt-0.5 text-xs font-medium text-danger">Expired</p>}
                            </td>
                            <td className="px-3 py-3 text-right">
                              <div className="inline-flex items-center gap-1">
                                <button type="button" onClick={() => openEdit(item)} aria-label={`Edit ${item.brand}`} className="inline-flex h-11 w-11 items-center justify-center rounded-input text-pine hover:bg-mint/60">
                                  <Pencil className="h-4 w-4" aria-hidden="true" />
                                </button>
                                <button type="button" disabled={busy} onClick={() => void handleDelete(item)} aria-label={`Delete ${item.brand}`} className="inline-flex h-11 w-11 items-center justify-center rounded-input text-danger hover:bg-danger/10 disabled:opacity-50">
                                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <ul className="mt-3 space-y-3 md:hidden">
                  {visible.map((item) => {
                    const expired = isExpired(item.expiry);
                    return (
                      <li key={item.id} className="rounded-input border border-ink/10 bg-paper p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-1">
                            <CheckboxTile label={`Select ${item.brand}`} checked={selected.has(item.id)} onChange={() => toggleSelect(item.id)} />
                            <span className="font-heading text-base font-semibold">{item.brand}</span>
                          </div>
                          <StatusBadge inStock={effectiveInStock(item)} />
                        </div>
                        <dl className="mt-2 grid grid-cols-2 gap-2 text-xs">
                          <div><dt className="text-ink/70">Salt</dt><dd className="font-medium">{item.salt || '—'}</dd></div>
                          <div><dt className="text-ink/70">Strength</dt><dd className="font-medium tabular">{item.strength}</dd></div>
                          <div><dt className="text-ink/70">Form / Pack</dt><dd className="font-medium">{item.form}{item.pack ? ` · ${item.pack}` : ''}</dd></div>
                          <div><dt className="text-ink/70">Qty (admin only)</dt><dd className="font-medium tabular">{item.quantity}</dd></div>
                          <div><dt className="text-ink/70">Expiry</dt><dd className="font-medium tabular">{item.expiry || '—'}{expired ? ' (expired)' : ''}</dd></div>
                          <div><dt className="text-ink/70">Manufacturer</dt><dd className="font-medium">{item.manufacturer || '—'}</dd></div>
                        </dl>
                        <div className="mt-3 flex gap-2 border-t border-ink/10 pt-2">
                          <button type="button" onClick={() => openEdit(item)} className={`${secondaryButton} flex-1 text-xs`}>
                            <Pencil className="h-4 w-4" aria-hidden="true" /> Edit
                          </button>
                          <button type="button" disabled={busy} onClick={() => void handleDelete(item)} className={`${buttonBase} flex-1 border border-danger/40 bg-white px-3 text-xs text-danger disabled:opacity-50`}>
                            <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {pages > 1 && (
                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-ink/10 pt-4 text-sm">
                    <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className={secondaryButton}>
                      Previous
                    </button>
                    <span className="text-xs font-medium text-ink/70">Page {page} of {pages}</span>
                    <button type="button" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} className={secondaryButton}>
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
          </>
        )}

        {items && items.length === 0 && (
          <div className="mt-4 rounded-input border border-ink/10 bg-paper p-8 text-center">
            <p className="font-heading text-base font-semibold">Draft stock is empty</p>
            <p className="mt-1 text-sm text-ink/75">Add a medicine or import your CSV / Excel file to get started.</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button type="button" onClick={openAdd} className={primaryButton}><Plus className="h-4 w-4" aria-hidden="true" /> Add medicine</button>
              <button type="button" onClick={() => setTab('import')} className={secondaryButton}><UploadCloud className="h-4 w-4" aria-hidden="true" /> Import file</button>
            </div>
          </div>
        )}
      </div>

      <p className="text-xs text-ink/65">
        Draft changes are private until you publish. Expired medicines are always published as out of stock. Exact
        quantity never appears on the public website or PDF.
      </p>

      {editor && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 sm:items-center sm:p-4" role="presentation" onClick={() => setEditor(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="stock-editor-title"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-t-card bg-white p-6 shadow-float sm:rounded-card sm:p-8"
          >
            <div className="flex items-center justify-between gap-4">
              <h2 id="stock-editor-title" className="font-heading text-lg font-semibold">{editor.id ? 'Edit medicine' : 'Add medicine'}</h2>
              <button type="button" onClick={() => setEditor(null)} aria-label="Close dialog" className="inline-flex h-11 w-11 items-center justify-center rounded-input text-ink/70 hover:bg-mint/60">
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            {formError && <div className="mt-4"><FeedbackBanner tone="error">{formError}</FeedbackBanner></div>}
            <form onSubmit={submitEditor} className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Brand" required>
                <TextInput autoFocus required value={editor.form.brand} onChange={(e) => setEditor({ ...editor, form: { ...editor.form, brand: e.target.value } })} placeholder="Brand name" />
              </Field>
              <Field label="Salt / Composition">
                <TextInput value={editor.form.salt} onChange={(e) => setEditor({ ...editor, form: { ...editor.form, salt: e.target.value } })} placeholder="Generic salt" />
              </Field>
              <Field label="Strength" required>
                <TextInput required value={editor.form.strength} onChange={(e) => setEditor({ ...editor, form: { ...editor.form, strength: e.target.value } })} placeholder="e.g. 500 mg" />
              </Field>
              <Field label="Form" required>
                <TextInput required value={editor.form.form} onChange={(e) => setEditor({ ...editor, form: { ...editor.form, form: e.target.value } })} placeholder="e.g. Tablet" />
              </Field>
              <Field label="Pack">
                <TextInput value={editor.form.pack} onChange={(e) => setEditor({ ...editor, form: { ...editor.form, pack: e.target.value } })} placeholder="e.g. 15 tabs" />
              </Field>
              <Field label="Manufacturer">
                <TextInput value={editor.form.manufacturer} onChange={(e) => setEditor({ ...editor, form: { ...editor.form, manufacturer: e.target.value } })} placeholder="Manufacturer" />
              </Field>
              <Field label="Quantity (admin only)" hint="Never shown on the public website">
                <TextInput type="number" min={0} max={1000000} value={editor.form.quantity} onChange={(e) => setEditor({ ...editor, form: { ...editor.form, quantity: Number(e.target.value) } })} />
              </Field>
              <Field label="Expiry" hint="YYYY, YYYY-MM or YYYY-MM-DD">
                <TextInput value={editor.form.expiry} onChange={(e) => setEditor({ ...editor, form: { ...editor.form, expiry: e.target.value } })} placeholder="YYYY-MM" />
              </Field>
              <div className="sm:col-span-2">
                <Checkbox label="Mark as in stock" checked={editor.form.inStock} onChange={(v) => setEditor({ ...editor, form: { ...editor.form, inStock: v } })} />
              </div>
              <div className="flex flex-wrap gap-3 sm:col-span-2">
                <button type="submit" disabled={saving} className={`${primaryButton} flex-1 disabled:opacity-50`}>
                  {saving ? 'Saving...' : editor.id ? 'Save changes' : 'Add to draft'}
                </button>
                <button type="button" onClick={() => setEditor(null)} className={secondaryButton}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {publishOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 sm:items-center sm:p-4" role="presentation" onClick={() => setPublishOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="publish-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-card bg-white p-6 shadow-float sm:rounded-card sm:p-8"
          >
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-mint/70 text-pine">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 id="publish-title" className="font-heading text-lg font-semibold">Publish weekly stock?</h2>
                <p className="mt-2 text-sm text-ink/80">
                  This replaces the public stock list with <strong>{items?.length ?? 0} draft items</strong> and records a new
                  dated version in history. Exact quantities stay private.
                </p>
              </div>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" disabled={publishing} onClick={() => void handlePublish()} className={`${primaryButton} flex-1 disabled:opacity-50`}>
                {publishing ? 'Publishing...' : 'Confirm publish'}
              </button>
              <button type="button" disabled={publishing} onClick={() => setPublishOpen(false)} className={secondaryButton}>Cancel</button>
            </div>
            <Link to="/stock" className="mt-4 inline-flex min-h-[44px] items-center text-sm font-semibold text-pine underline">
              View current public stock
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
