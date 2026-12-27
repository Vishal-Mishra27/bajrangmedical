import { API_CREDENTIALS, addAuthHeader, apiUrl } from './config';

export interface ShopProfile {
  name: string;
  tagline: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  mapUrl: string;
  hours: string;
  licenceHolder: string;
  form20: string;
  form21: string;
  licenceValidTill: string;
  gst: string;
  udyam: string;
  fssai: string;
  fssaiValidTill: string;
  declaration: string;
  logo: string;
  updatedAt?: string;
}

export interface Pharmacist {
  id: string;
  name: string;
  regNo: string;
  validTill: string;
  photoUrl: string;
  order: number;
}

export interface PublishedStockItem {
  brand: string;
  salt: string;
  strength: string;
  form: string;
  pack: string;
  manufacturer: string;
  inStock: boolean;
}

export interface StockResult {
  items: PublishedStockItem[];
  total: number;
  page: number;
  limit: number;
  forms: string[];
  updatedOn: string | null;
  version: number | null;
}

export interface StockMeta {
  updatedOn: string | null;
  version: number | null;
  publishedBy: string | null;
  itemCount: number;
  forms: string[];
  daysSincePublish: number | null;
  publishReminder: boolean;
  updateDay: string;
  shopName: string;
}

export interface DevStatus {
  devPreview: boolean;
  memoryStore: boolean;
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = 'ApiError';
  }
}

export async function apiGet<T>(path: string, signal?: AbortSignal): Promise<T> {
  const headers = new Headers({ Accept: 'application/json' });
  addAuthHeader(headers);
  const response = await fetch(apiUrl(path), {
    signal,
    headers,
    credentials: API_CREDENTIALS,
  });
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = (await response.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      // Non-JSON error response
    }
    throw new ApiError(response.status, message);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export function getProfile(signal?: AbortSignal): Promise<ShopProfile> {
  return apiGet<ShopProfile>('/api/profile', signal);
}

export function getPharmacists(signal?: AbortSignal): Promise<Pharmacist[]> {
  return apiGet<Pharmacist[]>('/api/pharmacists', signal);
}

export function getStockMeta(signal?: AbortSignal): Promise<StockMeta> {
  return apiGet<StockMeta>('/api/stock/meta', signal);
}

export function getDevStatus(signal?: AbortSignal): Promise<DevStatus> {
  return apiGet<DevStatus>('/api/dev-status', signal);
}

export interface StockSearchParams {
  q?: string;
  form?: string;
  page?: number;
  limit?: number;
}

export function getPublishedStock(params: StockSearchParams = {}, signal?: AbortSignal): Promise<StockResult> {
  const query = new URLSearchParams();
  if (params.q?.trim()) query.set('q', params.q.trim());
  if (params.form) query.set('form', params.form);
  if (params.page) query.set('page', String(params.page));
  if (params.limit) query.set('limit', String(params.limit));
  const suffix = query.toString();
  return apiGet<StockResult>(`/api/stock${suffix ? `?${suffix}` : ''}`, signal);
}

/** Read the double-submit CSRF cookie set by the server (needed for Phase 5 admin writes). */
export function readCsrfCookie(): string | undefined {
  const match = document.cookie.match(/(?:^|;\s*)pharmacy_csrf=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : undefined;
}

export function whatsappLink(number: string, message?: string): string {
  const digits = number.replace(/[^\d]/g, '');
  const text = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${digits}${text}`;
}

export function telLink(number: string): string {
  return `tel:${number.replace(/[^\d+]/g, '')}`;
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return 'Not published yet';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Not published yet';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(date);
}
