import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { KeyRound, Pencil, Plus, Save, Trash2, Upload, X } from 'lucide-react';
import { ApiError, type Pharmacist, type ShopProfile } from '../api';
import { changePassword, createPharmacist, deletePharmacist, getAdminPharmacists, updatePharmacist, updateProfile, uploadImage, uploadPharmacistPhoto } from './api';
import { FeedbackBanner, Field, TextArea, TextInput } from './fields';
import { primaryButton, secondaryButton } from '../components/ui';
import type { PanelProps } from './shared';
import { assetUrl } from '../config';

type PharmacistEditor = { id?: string; name: string; regNo: string; validTill: string; photo: File | null };
const EMPTY_PHARMACIST: PharmacistEditor = { name: '', regNo: '', validTill: '', photo: null };

/** Show seeded {{PLACEHOLDER}} values as empty inputs so optional fields stay valid until filled. */
function clearPlaceholders(profile: ShopProfile): ShopProfile {
  const next = { ...profile };
  for (const key of Object.keys(next) as Array<keyof ShopProfile>) {
    const value = next[key];
    if (typeof value === 'string' && /^\{\{[^}]+\}\}$/.test(value.trim())) {
      (next as Record<string, unknown>)[key] = '';
    }
  }
  return next;
}

export default function SettingsPanel({ notify, profile, refreshProfile }: PanelProps) {
  const [form, setForm] = useState<ShopProfile | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [pharmacists, setPharmacists] = useState<Pharmacist[] | null>(null);
  const [editor, setEditor] = useState<PharmacistEditor | null>(null);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [savingPharmacist, setSavingPharmacist] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [pwCurrent, setPwCurrent] = useState('');
  const [pwNext, setPwNext] = useState('');
  const [pwConfirm, setPwConfirm] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  useEffect(() => {
    if (profile && !form) setForm(clearPlaceholders(profile));
  }, [profile, form]);

  const loadPharmacists = useCallback(async () => {
    try {
      setPharmacists(await getAdminPharmacists());
    } catch (err) {
      notify('error', err instanceof ApiError ? err.message : 'Could not load pharmacists');
    }
  }, [notify]);

  useEffect(() => { void loadPharmacists(); }, [loadPharmacists]);

  useEffect(() => {
    if (!editor) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setEditor(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editor]);

  function setField<K extends keyof ShopProfile>(key: K, value: ShopProfile[K]) {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
  }

  async function submitProfile(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    setProfileError(null);
    setSavingProfile(true);
    try {
      const saved = await updateProfile(form);
      setForm(saved);
      refreshProfile();
      notify('success', 'Shop details saved. Public disclosure is updated.');
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Could not save shop details';
      setProfileError(message);
      notify('error', message);
    } finally {
      setSavingProfile(false);
    }
  }

  async function submitPharmacist(e: FormEvent) {
    e.preventDefault();
    if (!editor) return;
    setEditorError(null);
    setSavingPharmacist(true);
    try {
      const data = { name: editor.name.trim(), regNo: editor.regNo.trim(), validTill: editor.validTill.trim() };
      if (!data.name) { setEditorError('Pharmacist name is required.'); return; }
      const saved = editor.id
        ? await updatePharmacist(editor.id, data)
        : await createPharmacist({ ...data, photoUrl: '', order: pharmacists?.length ?? 0 });
      if (editor.photo) {
        await uploadPharmacistPhoto(saved.id, editor.photo);
      }
      notify('success', editor.id ? 'Pharmacist details updated.' : 'Pharmacist added.');
      setEditor(null);
      await loadPharmacists();
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Could not save pharmacist';
      setEditorError(message);
      notify('error', message);
    } finally {
      setSavingPharmacist(false);
    }
  }

  async function handleDeletePharmacist(item: Pharmacist) {
    if (!window.confirm(`Remove ${item.name} from the published pharmacist list?`)) return;
    try {
      await deletePharmacist(item.id);
      notify('success', 'Pharmacist removed.');
      await loadPharmacists();
    } catch (err) {
      notify('error', err instanceof ApiError ? err.message : 'Could not remove pharmacist');
    }
  }

  async function handlePhotoUpload(id: string, e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type) || file.size > 1024 * 1024) {
      notify('error', 'Upload a JPG or PNG photo under 1 MB.');
      return;
    }
    try {
      await uploadPharmacistPhoto(id, file);
      notify('success', 'Pharmacist photo uploaded.');
      await loadPharmacists();
    } catch (err) {
      notify('error', err instanceof ApiError ? err.message : 'Could not upload photo');
    }
  }

  async function handleLogoUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type) || file.size > 1024 * 1024) {
      notify('error', 'Upload a JPG or PNG logo under 1 MB.');
      return;
    }
    setUploadingLogo(true);
    try {
      const { url } = await uploadImage(file);
      setForm((prev) => (prev ? { ...prev, logo: url } : prev));
      notify('success', 'Logo uploaded. Click "Save shop details" to publish it.');
    } catch (err) {
      notify('error', err instanceof ApiError ? err.message : 'Could not upload logo');
    } finally {
      setUploadingLogo(false);
    }
  }

  async function submitPassword(e: FormEvent) {
    e.preventDefault();
    setPasswordError(null);
    if (pwNext.length < 8) { setPasswordError('New password must be at least 8 characters.'); return; }
    if (pwNext !== pwConfirm) { setPasswordError('New password and confirmation do not match.'); return; }
    setSavingPassword(true);
    try {
      await changePassword(pwCurrent, pwNext);
      setPwCurrent('');
      setPwNext('');
      setPwConfirm('');
      notify('success', 'Password changed.');
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Could not change password';
      setPasswordError(message);
      notify('error', message);
    } finally {
      setSavingPassword(false);
    }
  }

  function validPhotoUrl(url: string): string | null {
    return url && (url.startsWith('/uploads/') || url.startsWith('http')) ? url : null;
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-pine">Shop configuration</p>
        <h1 className="mt-1 font-heading text-2xl font-semibold">Details &amp; pharmacists</h1>
        <p className="mt-1 text-sm text-ink/80">
          Enter details exactly as printed on your original licence and registration documents. Changes appear on the
          public Disclosure and Home pages.
        </p>
      </div>

      {!form ? (
        <div className="rounded-card border border-ink/10 bg-white p-8 text-sm text-ink/70">Loading shop details...</div>
      ) : (
        <form onSubmit={submitProfile} className="space-y-6 rounded-card border border-ink/10 bg-white p-6 sm:p-8">
          <div>
            <h2 className="font-heading text-lg font-semibold">1. Shop identity &amp; contact</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Shop name" required>
                <TextInput required value={form.name} onChange={(e) => setField('name', e.target.value)} placeholder="Your shop name as on licence" />
              </Field>
              <Field label="Tagline">
                <TextInput value={form.tagline} onChange={(e) => setField('tagline', e.target.value)} />
              </Field>
              <Field label="Phone">
                <TextInput value={form.phone} onChange={(e) => setField('phone', e.target.value)} />
              </Field>
              <Field label="WhatsApp number">
                <TextInput value={form.whatsapp} onChange={(e) => setField('whatsapp', e.target.value)} />
              </Field>
              <Field label="Email">
                <TextInput type="text" inputMode="email" value={form.email} onChange={(e) => setField('email', e.target.value)} />
              </Field>
              <Field label="Opening hours">
                <TextInput value={form.hours} onChange={(e) => setField('hours', e.target.value)} placeholder="Mon–Sat 9 AM–9 PM" />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Full premises address">
                  <TextArea value={form.address} onChange={(e) => setField('address', e.target.value)} />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label="Google Maps link" hint="Must start with https://">
                  <TextInput type="text" inputMode="url" value={form.mapUrl} onChange={(e) => setField('mapUrl', e.target.value)} placeholder="https://maps.google.com/..." />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label="Shop logo" hint="Paste a logo link or upload a JPG/PNG (max 1 MB), then save shop details.">
                  <div className="space-y-3">
                    <TextInput type="text" inputMode="url" value={form.logo} onChange={(e) => setField('logo', e.target.value)} placeholder="https://... or /uploads/..." />
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-input border border-pine px-4 text-sm font-semibold text-pine hover:bg-mint/60">
                        <Upload className="h-4 w-4" aria-hidden="true" />
                        {uploadingLogo ? 'Uploading...' : 'Upload logo'}
                        <input type="file" accept="image/jpeg,image/png" className="sr-only" disabled={uploadingLogo} onChange={(e) => void handleLogoUpload(e)} />
                      </label>
                      {validPhotoUrl(form.logo) && (
                        <img src={assetUrl(form.logo)} alt="Shop logo preview" className="h-14 w-14 rounded-input border border-ink/10 bg-paper object-contain p-1" />
                      )}
                    </div>
                  </div>
                </Field>
              </div>
            </div>
          </div>

          <div className="border-t border-ink/10 pt-6">
            <h2 className="font-heading text-lg font-semibold">2. Drug licence (Form 20 &amp; Form 21)</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Form 20 number">
                <TextInput value={form.form20} onChange={(e) => setField('form20', e.target.value)} />
              </Field>
              <Field label="Form 21 number">
                <TextInput value={form.form21} onChange={(e) => setField('form21', e.target.value)} />
              </Field>
              <Field label="Licence valid till">
                <TextInput value={form.licenceValidTill} onChange={(e) => setField('licenceValidTill', e.target.value)} />
              </Field>
              <Field label="Licence holder">
                <TextInput value={form.licenceHolder} onChange={(e) => setField('licenceHolder', e.target.value)} />
              </Field>
            </div>
          </div>

          <div className="border-t border-ink/10 pt-6">
            <h2 className="font-heading text-lg font-semibold">3. Other registrations (if applicable)</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="GST number">
                <TextInput value={form.gst} onChange={(e) => setField('gst', e.target.value)} />
              </Field>
              <Field label="Udyam registration">
                <TextInput value={form.udyam} onChange={(e) => setField('udyam', e.target.value)} />
              </Field>
              <Field label="FSSAI number">
                <TextInput value={form.fssai} onChange={(e) => setField('fssai', e.target.value)} />
              </Field>
              <Field label="FSSAI valid till">
                <TextInput value={form.fssaiValidTill} onChange={(e) => setField('fssaiValidTill', e.target.value)} />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Declaration">
                  <TextArea value={form.declaration} onChange={(e) => setField('declaration', e.target.value)} />
                </Field>
              </div>
            </div>
          </div>

          {profileError && <FeedbackBanner tone="error">{profileError}</FeedbackBanner>}
          <div className="flex flex-wrap gap-3 border-t border-ink/10 pt-5">
            <button type="submit" disabled={savingProfile} className={`${primaryButton} disabled:opacity-50`}>
              <Save className="h-4 w-4" aria-hidden="true" />
              {savingProfile ? 'Saving...' : 'Save shop details'}
            </button>
          </div>
        </form>
      )}

      <section className="rounded-card border border-ink/10 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-lg font-semibold">4. Registered pharmacists</h2>
            <p className="mt-1 text-sm text-ink/80">Photo, name, UPPC registration number and validity are published on the Disclosure page.</p>
          </div>
          <button
            type="button"
            onClick={() => { setEditorError(null); setEditor({ ...EMPTY_PHARMACIST }); }}
            className={secondaryButton}
          >
            <Plus className="h-4 w-4" aria-hidden="true" /> Add pharmacist
          </button>
        </div>

        {pharmacists === null ? (
          <p className="mt-5 text-sm text-ink/70">Loading pharmacists...</p>
        ) : pharmacists.length === 0 ? (
          <p className="mt-5 rounded-input border border-ink/10 bg-paper p-6 text-center text-sm text-ink/75">
            No pharmacists added yet. Add the registered pharmacist shown on your licence.
          </p>
        ) : (
          <ul className="mt-5 space-y-4">
            {pharmacists.map((item) => {
              const photo = validPhotoUrl(item.photoUrl);
              return (
                <li key={item.id} className="flex flex-col gap-4 rounded-input border border-ink/10 bg-paper p-4 sm:flex-row sm:items-center">
                  <div className="h-24 w-24 shrink-0 overflow-hidden rounded-input border border-ink/10 bg-mint/50">
                    {photo ? (
                      <img src={assetUrl(photo)} alt={`Photo of ${item.name}`} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs text-ink/70">No photo</div>
                    )}
                  </div>
                  <dl className="min-w-0 flex-1 space-y-1 text-sm">
                    <div><dt className="inline text-ink/65">Name: </dt><dd className="inline font-semibold">{item.name}</dd></div>
                    <div><dt className="inline text-ink/65">UPPC reg. no.: </dt><dd className="inline font-medium tabular">{item.regNo || '—'}</dd></div>
                    <div><dt className="inline text-ink/65">Valid till: </dt><dd className="inline font-medium tabular">{item.validTill || '—'}</dd></div>
                  </dl>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-input border border-pine px-3 text-xs font-semibold text-pine hover:bg-mint/60">
                      <Upload className="h-4 w-4" aria-hidden="true" />
                      Photo
                      <input type="file" accept="image/jpeg,image/png" className="sr-only" onChange={(e) => void handlePhotoUpload(item.id, e)} />
                    </label>
                    <button type="button" onClick={() => { setEditorError(null); setEditor({ id: item.id, name: item.name, regNo: item.regNo, validTill: item.validTill, photo: null }); }} className={`${secondaryButton} px-3 text-xs`}>
                      <Pencil className="h-4 w-4" aria-hidden="true" /> Edit
                    </button>
                    <button type="button" onClick={() => void handleDeletePharmacist(item)} className={`${buttonBaseDanger} text-xs`}>
                      <Trash2 className="h-4 w-4" aria-hidden="true" /> Remove
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="rounded-card border border-ink/10 bg-white p-6 sm:p-8">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-pine">Account security</p>
          <h2 className="mt-1 font-heading text-lg font-semibold">Change admin password</h2>
          <p className="mt-1 text-sm text-ink/80">Use a strong password with at least 8 characters.</p>
        </div>
        {passwordError && <div className="mt-4"><FeedbackBanner tone="error">{passwordError}</FeedbackBanner></div>}
        <form onSubmit={submitPassword} className="mt-5 grid gap-4 sm:max-w-lg">
          <Field label="Current password" required>
            <TextInput type="password" autoComplete="current-password" required value={pwCurrent} onChange={(e) => setPwCurrent(e.target.value)} />
          </Field>
          <Field label="New password" required hint="At least 8 characters.">
            <TextInput type="password" autoComplete="new-password" required value={pwNext} onChange={(e) => setPwNext(e.target.value)} />
          </Field>
          <Field label="Confirm new password" required>
            <TextInput type="password" autoComplete="new-password" required value={pwConfirm} onChange={(e) => setPwConfirm(e.target.value)} />
          </Field>
          <div className="pt-1">
            <button type="submit" disabled={savingPassword} className={`${primaryButton} disabled:opacity-50`}>
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              {savingPassword ? 'Changing...' : 'Change password'}
            </button>
          </div>
        </form>
      </section>

      {editor && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 sm:items-center sm:p-4" role="presentation" onClick={() => setEditor(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pharmacist-editor-title"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-card bg-white p-6 shadow-float sm:rounded-card sm:p-8"
          >
            <div className="flex items-center justify-between gap-4">
              <h2 id="pharmacist-editor-title" className="font-heading text-lg font-semibold">
                {editor.id ? 'Edit pharmacist' : 'Add pharmacist'}
              </h2>
              <button type="button" onClick={() => setEditor(null)} aria-label="Close dialog" className="inline-flex h-11 w-11 items-center justify-center rounded-input text-ink/70 hover:bg-mint/60">
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            {editorError && <div className="mt-4"><FeedbackBanner tone="error">{editorError}</FeedbackBanner></div>}
            <form onSubmit={submitPharmacist} className="mt-5 space-y-4">
              <Field label="Pharmacist name" required>
                <TextInput autoFocus required value={editor.name} onChange={(e) => setEditor({ ...editor, name: e.target.value })} />
              </Field>
              <Field label="UPPC registration number">
                <TextInput value={editor.regNo} onChange={(e) => setEditor({ ...editor, regNo: e.target.value })} />
              </Field>
              <Field label="Registration valid till">
                <TextInput value={editor.validTill} onChange={(e) => setEditor({ ...editor, validTill: e.target.value })} />
              </Field>
              <Field label="Photo (JPG or PNG, max 1 MB)" hint="Optional when adding; you can also upload later from the list.">
                <input
                  type="file"
                  accept="image/jpeg,image/png"
                  onChange={(e) => setEditor({ ...editor, photo: e.target.files?.[0] ?? null })}
                  className="block w-full text-sm text-ink file:mr-3 file:min-h-[44px] file:rounded-input file:border-0 file:bg-pine file:px-4 file:text-sm file:font-semibold file:text-white"
                />
              </Field>
              <div className="flex flex-wrap gap-3 pt-2">
                <button type="submit" disabled={savingPharmacist} className={`${primaryButton} flex-1 disabled:opacity-50`}>
                  {savingPharmacist ? 'Saving...' : editor.id ? 'Save changes' : 'Add pharmacist'}
                </button>
                <button type="button" onClick={() => setEditor(null)} className={secondaryButton}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const buttonBaseDanger =
  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-input border border-danger/40 bg-white px-3 text-sm font-semibold text-danger hover:bg-danger/10';
