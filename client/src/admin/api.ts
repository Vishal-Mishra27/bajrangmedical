import { ApiError, apiGet, getStockMeta, readCsrfCookie, type Pharmacist, type ShopProfile, type StockMeta } from '../api';
import {
  API_CREDENTIALS, IS_CROSS_ORIGIN_API, addAuthHeader, apiUrl, clearAdminToken, getAdminToken, setAdminToken,
} from '../config';

export interface AuthMe {
  authenticated: boolean;
  email: string | null;
}

export interface DraftStockItem {
  id: string;
  brand: string;
  salt: string;
  strength: string;
  form: string;
  pack: string;
  manufacturer: string;
  quantity: number;
  expiry: string;
  inStock: boolean;
}

export type DraftStockInput = Omit<DraftStockItem, 'id'>;

export interface ImportRowError {
  row: number;
  message: string;
}

export interface ImportPreview {
  headers: string[];
  totalRows: number;
  validRows: DraftStockInput[];
  errors: ImportRowError[];
  preview: Array<{ row: number } & DraftStockInput>;
}

export interface ImportConfirmResult {
  ok: boolean;
  mode: 'replace' | 'merge';
  upserted: number;
}

export interface Snapshot {
  id: string;
  version: number;
  publishedAt: string;
  publishedBy: string;
  itemCount: number;
  isCurrent: boolean;
}

async function ensureCsrf(): Promise<string> {
  // On a separate backend host the cookie on this domain may be stale, so always
  // ask the backend for the token matching the cookie it will actually receive.
  if (IS_CROSS_ORIGIN_API) {
    const health = await apiGet<{ csrfToken?: string }>('/api/health');
    if (health.csrfToken) return health.csrfToken;
  }
  let token = readCsrfCookie();
  if (!token) {
    const health = await apiGet<{ csrfToken?: string }>('/api/health');
    token = health.csrfToken ?? readCsrfCookie();
  }
  if (!token) throw new ApiError(403, 'Security token missing. Please refresh the page.');
  return token;
}

async function request<T>(path: string, init: RequestInit = {}, skipCsrf = false): Promise<T> {
  const headers = new Headers(init.headers);
  if (getAdminToken()) {
    addAuthHeader(headers);
  } else if (!skipCsrf) {
    headers.set('x-csrf-token', await ensureCsrf());
  }
  if (init.body && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  // Render's free tier can return a transient 502/503 while waking up; those gateway
  // responses lack CORS headers, so browsers report them as a "CORS error".
  // Retry uploads once before surfacing a failure.
  const isUpload = init.body instanceof FormData;
  let response: Response | null = null;
  for (let attempt = 0; attempt < (isUpload ? 2 : 1); attempt++) {
    try {
      response = await fetch(apiUrl(path), { ...init, headers, credentials: API_CREDENTIALS });
      if (!isUpload || response.status < 500 || response.status > 599) break;
    } catch {
      // Retry transient network failures for uploads once.
    }
    if (isUpload && attempt === 0) await new Promise((r) => setTimeout(r, 800));
  }
  if (!response) {
    throw new ApiError(0, 'Could not reach the server. Check your connection and try again.');
  }
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = (await response.json()) as {
        error?: string;
        issues?: Array<{ path: string; message: string }>;
      };
      if (body.error) message = body.error;
      if (body.issues?.length) {
        message += ': ' + body.issues.map((i) => `${i.path ? `${i.path}: ` : ''}${i.message}`).join('; ');
      }
    } catch {
      // Non-JSON error response
    }
    throw new ApiError(response.status, message);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export function getAuthMe(signal?: AbortSignal): Promise<AuthMe> {
  return apiGet<AuthMe>('/api/auth/me', signal);
}

export async function login(email: string, password: string): Promise<{ ok: boolean; email: string }> {
  const result = await request<{ ok: boolean; email: string; token?: string }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  }, true);
  if (result.token) setAdminToken(result.token);
  return { ok: result.ok, email: result.email };
}

export async function logout(): Promise<{ ok: boolean }> {
  try {
    return await request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
  } finally {
    clearAdminToken();
  }
}

export function getAdminProfile(): Promise<ShopProfile> {
  return apiGet<ShopProfile>('/api/profile');
}

export function updateProfile(data: ShopProfile): Promise<ShopProfile> {
  return request('/api/admin/profile', { method: 'PUT', body: JSON.stringify(data) });
}

export function getAdminPharmacists(): Promise<Pharmacist[]> {
  return apiGet<Pharmacist[]>('/api/pharmacists');
}

export function createPharmacist(data: Omit<Pharmacist, 'id'>): Promise<Pharmacist> {
  return request('/api/admin/pharmacists', { method: 'POST', body: JSON.stringify(data) });
}

export function updatePharmacist(id: string, data: Partial<Omit<Pharmacist, 'id'>>): Promise<Pharmacist> {
  return request(`/api/admin/pharmacists/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export function deletePharmacist(id: string): Promise<void> {
  return request(`/api/admin/pharmacists/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function uploadPharmacistPhoto(id: string, file: File): Promise<Pharmacist> {
  const form = new FormData();
  form.append('photo', file);
  return request(`/api/admin/pharmacists/${encodeURIComponent(id)}/photo`, {
    method: 'POST',
    body: form,
  });
}

export function uploadImage(file: File): Promise<{ url: string }> {
  const form = new FormData();
  form.append('file', file);
  return request('/api/admin/upload/image', { method: 'POST', body: form });
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<{ ok: boolean }> {
  const result = await request<{ ok: boolean; token?: string }>('/api/admin/password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  if (result.token) setAdminToken(result.token);
  return { ok: result.ok };
}

export function listDraftStock(): Promise<DraftStockItem[]> {
  return apiGet<DraftStockItem[]>('/api/admin/stock');
}

export function createDraft(data: DraftStockInput): Promise<DraftStockItem> {
  return request('/api/admin/stock', { method: 'POST', body: JSON.stringify(data) });
}

export function updateDraft(id: string, data: Partial<DraftStockInput>): Promise<DraftStockItem> {
  return request(`/api/admin/stock/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export function deleteDraft(id: string): Promise<void> {
  return request(`/api/admin/stock/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function bulkStatus(ids: string[], inStock: boolean): Promise<{ updated: number }> {
  return request('/api/admin/stock/bulk-status', {
    method: 'POST',
    body: JSON.stringify({ ids, inStock }),
  });
}

export function previewImport(file: File): Promise<ImportPreview> {
  const form = new FormData();
  form.append('file', file);
  return request('/api/admin/stock/import', { method: 'POST', body: form });
}

export function confirmImport(mode: 'replace' | 'merge', items: DraftStockInput[]): Promise<ImportConfirmResult> {
  return request('/api/admin/stock/import/confirm', {
    method: 'POST',
    body: JSON.stringify({ mode, items }),
  });
}

export function publishStock(): Promise<{ id: string; version: number; publishedAt: string; itemCount: number }> {
  return request('/api/admin/stock/publish', { method: 'POST' });
}

export function listSnapshots(): Promise<Snapshot[]> {
  return apiGet<Snapshot[]>('/api/admin/snapshots');
}

export { getStockMeta, type StockMeta, type ShopProfile, type Pharmacist, ApiError };
