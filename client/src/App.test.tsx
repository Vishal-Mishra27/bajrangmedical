import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';

const profile = {
  name: 'Test Pharmacy',
  tagline: 'Care you can count on',
  phone: '9876543210',
  whatsapp: '9876543210',
  email: 'shop@example.com',
  address: '42 Test Road, Lucknow, Uttar Pradesh',
  mapUrl: 'https://maps.google.com/?q=Lucknow',
  hours: 'Mon–Sat 9 AM–9 PM',
  licenceHolder: 'Test Holder',
  form20: '20-A-1234',
  form21: '21-B-5678',
  licenceValidTill: '31-12-2030',
  gst: 'GST-TEST-1',
  udyam: 'UDYAM-TEST-1',
  fssai: 'FSSAI-TEST-1',
  fssaiValidTill: '31-12-2029',
  declaration: 'We declare that the details shown are true.',
  logo: '',
};

const pharmacists = [
  { id: 'p1', name: 'Dr. A Pharmacist', regNo: 'UPPC/1234', validTill: '31-12-2030', photoUrl: '', order: 0 },
];

const meta = {
  updatedOn: '2026-12-20T10:00:00.000Z',
  version: 3,
  itemCount: 2,
  forms: ['Tablet', 'Syrup'],
  daysSincePublish: 6,
  publishReminder: false,
  updateDay: 'Sunday',
  shopName: 'Test Pharmacy',
};

const items = [
  {
    brand: 'TestBrand',
    salt: 'Paracetamol',
    strength: '500 mg',
    form: 'Tablet',
    pack: '15 tabs',
    manufacturer: 'Test Labs',
    inStock: true,
  },
  {
    brand: 'OldBrand',
    salt: 'Amoxicillin',
    strength: '250 mg',
    form: 'Capsule',
    pack: '10 caps',
    manufacturer: 'Test Labs',
    inStock: false,
  },
];

function mockFetch() {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    const json = (body: unknown) => new Response(JSON.stringify(body), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
    if (url.startsWith('/api/profile')) return json(profile);
    if (url.startsWith('/api/pharmacists')) return json(pharmacists);
    if (url.startsWith('/api/stock/meta')) return json(meta);
    if (url.startsWith('/api/dev-status')) return json({ devPreview: false, memoryStore: false });
    if (url.startsWith('/api/stock?')) {
      const q = new URL(url, 'http://localhost').searchParams.get('q') ?? '';
      const matched = q ? items.filter((i) => `${i.brand} ${i.salt}`.toLowerCase().includes(q.toLowerCase())) : items;
      return json({ items: matched, total: matched.length, page: 1, limit: 20, forms: meta.forms, updatedOn: meta.updatedOn, version: 3 });
    }
    if (url.startsWith('/api/qr')) return new Response('<svg />', { headers: { 'Content-Type': 'image/svg+xml' } });
    return new Response('Not found', { status: 404 });
  });
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

describe('Public site', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', mockFetch());
    vi.stubGlobal('scrollTo', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders Home with search, contact and last update', async () => {
    renderAt('/');
    expect(await screen.findByRole('heading', { name: 'Test Pharmacy', level: 1 })).toBeInTheDocument();
    expect(screen.getByLabelText('Search medicine availability')).toBeInTheDocument();
    expect(screen.getByText(/Last stock update:/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Call us/i })).toHaveAttribute('href', 'tel:9876543210');
  });

  it('shows every mandatory disclosure field', async () => {
    renderAt('/disclosure');
    expect(await screen.findByText('20-A-1234')).toBeInTheDocument();
    for (const value of [
      '21-B-5678',
      '31-12-2030',
      'Test Holder',
      'Dr. A Pharmacist',
      'UPPC/1234',
      '42 Test Road, Lucknow, Uttar Pradesh',
      'GST-TEST-1',
      'UDYAM-TEST-1',
      'FSSAI-TEST-1',
      '31-12-2029',
      'We declare that the details shown are true.',
    ]) {
      expect(screen.getAllByText(value).length).toBeGreaterThan(0);
    }
    expect(screen.getByText(/Form 20 no\./)).toBeInTheDocument();
    expect(screen.getByText(/Form 21 no\./)).toBeInTheDocument();
    expect(screen.getByText(/UPPC registration no\./)).toBeInTheDocument();
  });

  it('lists public stock with status and no quantity', async () => {
    renderAt('/stock');
    expect((await screen.findAllByText('TestBrand')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('OldBrand').length).toBeGreaterThan(0);
    expect(screen.getAllByText('In stock').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Out of stock').length).toBeGreaterThan(0);
    expect(screen.queryByRole('columnheader', { name: /quantity/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/qty/i)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /PDF/i })).toHaveAttribute('href', '/api/stock/pdf');
  });

  it('shows the designed empty state when no medicine matches', async () => {
    renderAt('/stock?q=nomatch');
    await waitFor(() => {
      expect(screen.getByText('No medicine found. Call us to check.')).toBeInTheDocument();
    });
  });

  it('renders official portal links in the footer', async () => {
    renderAt('/');
    await screen.findByRole('heading', { name: 'Test Pharmacy', level: 1 });
    expect(screen.getByRole('link', { name: /UPFSDA/i })).toHaveAttribute('href', 'https://upfsda.up.gov.in/');
    expect(screen.getByRole('link', { name: /CDSCO/i })).toHaveAttribute('href', 'https://cdsco.gov.in/');
    expect(screen.getByRole('link', { name: /PCI/i })).toHaveAttribute('href', 'https://www.pci.nic.in/');
    expect(screen.getByRole('link', { name: /NPPA/i })).toHaveAttribute('href', 'https://nppa.gov.in/');
  });

  it('shows 404 page for unknown routes', async () => {
    renderAt('/does-not-exist');
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });
});
