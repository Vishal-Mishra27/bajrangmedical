import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AdminPage from './AdminPage';
import { ThemeProvider } from '../theme';

const profile = {
  name: 'Test Pharmacy',
  tagline: '',
  phone: '9876543210',
  whatsapp: '9876543210',
  email: 'shop@example.com',
  address: '42 Test Road',
  mapUrl: '',
  hours: '9 AM–9 PM',
  licenceHolder: 'Holder',
  form20: '20-A',
  form21: '21-B',
  licenceValidTill: '2030',
  gst: '',
  udyam: '',
  fssai: '',
  fssaiValidTill: '',
  declaration: '',
  logo: '',
};

const meta = {
  updatedOn: '2026-12-20T10:00:00.000Z',
  version: 2,
  publishedBy: 'admin@example.com',
  itemCount: 1,
  forms: ['Tablet'],
  daysSincePublish: 6,
  publishReminder: false,
  updateDay: 'Sunday',
  shopName: 'Test Pharmacy',
};

const draft = [
  {
    id: 's1', brand: 'TestBrand', salt: 'Paracetamol', strength: '500 mg',
    form: 'Tablet', pack: '15 tabs', manufacturer: 'Test Labs', quantity: 20,
    expiry: '2028-12', inStock: true,
  },
];

function mockAdminFetch(startAuthed = false) {
  let authed = startAuthed;
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? 'GET';
    if (url === '/api/health') return json({ status: 'ok' });
    if (url === '/api/auth/me') return json({ authenticated: authed, email: authed ? 'admin@example.com' : null });
    if (url === '/api/profile') return json(profile);
    if (url === '/api/stock/meta') return json(meta);
    if (url === '/api/auth/login' && method === 'POST') {
      authed = true;
      return json({ ok: true, email: 'admin@example.com' });
    }
    if (url === '/api/admin/stock' && method === 'GET') return json(draft);
    if (url === '/api/admin/stock' && method === 'POST') {
      const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
      return json({ ...draft[0], id: 's2', ...body }, 201);
    }
    if (url === '/api/admin/stock/publish' && method === 'POST') {
      return json({ id: 'v3', version: 3, publishedAt: '2026-12-26T10:00:00.000Z', itemCount: 2 });
    }
    if (url === '/api/admin/stock/import' && method === 'POST') {
      return json({
        headers: ['brand', 'strength', 'form'],
        totalRows: 2,
        validRows: [{ brand: 'Imported', salt: '', strength: '10 mg', form: 'Tablet', pack: '', manufacturer: '', quantity: 0, expiry: '', inStock: true }],
        errors: [{ row: 3, message: 'brand: Required' }],
        preview: [{ row: 2, brand: 'Imported', salt: '', strength: '10 mg', form: 'Tablet', pack: '', manufacturer: '', quantity: 0, expiry: '', inStock: true }],
      });
    }
    if (url === '/api/admin/stock/import/confirm' && method === 'POST') return json({ ok: true, mode: 'merge', upserted: 1 });
    if (url === '/api/admin/snapshots') return json([
      { id: 'v2', version: 2, publishedAt: '2026-12-20T10:00:00.000Z', publishedBy: 'admin@example.com', itemCount: 1, isCurrent: true },
    ]);
    if (url === '/api/pharmacists') return json([]);
    return new Response('Not found', { status: 404 });
  });
}

function renderAdmin(path = '/admin') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ThemeProvider>
        <AdminPage />
      </ThemeProvider>
    </MemoryRouter>,
  );
}

describe('Admin UI', () => {
  beforeEach(() => {
    sessionStorage.clear();
    document.cookie = 'pharmacy_csrf=test-csrf-token';
    vi.stubGlobal('fetch', mockAdminFetch(true));
    vi.stubGlobal('scrollTo', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('requires sign-in before showing admin tools', async () => {
    vi.stubGlobal('fetch', mockAdminFetch(false));
    renderAdmin();
    expect(await screen.findByRole('heading', { name: /Admin$/ })).toBeInTheDocument();
    expect(screen.getByLabelText(/Password/)).toBeInTheDocument();
    expect(screen.queryByText('Manage medicines')).not.toBeInTheDocument();
  });

  it('signs in and shows dashboard stats', async () => {
    vi.stubGlobal('fetch', mockAdminFetch(false));
    renderAdmin();
    const email = await screen.findByLabelText(/Email/);
    fireEvent.change(email, { target: { value: 'admin@example.com' } });
    fireEvent.change(screen.getByLabelText(/Password/), { target: { value: 'secret' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('heading', { name: 'Weekly stock & disclosure' })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('Draft items')).toBeInTheDocument());
    expect(screen.getByText('20 Dec 2026')).toBeInTheDocument();
  });

  it('manages draft stock and publishes from the stock tab', async () => {
    renderAdmin('/admin?tab=stock');
    expect(await screen.findByRole('heading', { name: 'Manage medicines' })).toBeInTheDocument();
    expect((await screen.findAllByText('TestBrand')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('20').length).toBeGreaterThan(0); // admin-only quantity is visible in draft
    fireEvent.click(screen.getByRole('button', { name: /Publish update/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm publish' }));
    await waitFor(() => expect(screen.getByText(/Published version 3/)).toBeInTheDocument());
  });

  it('previews import errors and confirms valid rows', async () => {
    renderAdmin('/admin?tab=import');
    expect(await screen.findByRole('heading', { name: 'Import CSV or Excel' })).toBeInTheDocument();
    const file = new File(['brand,strength,form\nImported,10 mg,Tablet'], 'stock.csv', { type: 'text/csv' });
    fireEvent.change(screen.getByLabelText('Choose .csv or .xlsx file'), { target: { files: [file] } });
    fireEvent.click(screen.getByRole('button', { name: /Upload & check rows/ }));
    expect(await screen.findByText(/Check rows before importing/)).toBeInTheDocument();
    expect(screen.getByText(/Row 3: brand: Required/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Confirm 1 valid row/ }));
    expect(await screen.findByText(/Ready to publish/)).toBeInTheDocument();
  });

  it('shows publish history and QR counter poster', async () => {
    renderAdmin('/admin?tab=history');
    expect(await screen.findByText('Version 2')).toBeInTheDocument();
    expect(screen.getByText('Current public list')).toBeInTheDocument();
  });
});
