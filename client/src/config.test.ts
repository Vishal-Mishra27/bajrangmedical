import { afterEach, describe, expect, it, vi } from 'vitest';

async function loadConfig(url: string | undefined, dev = false) {
  vi.resetModules();
  vi.stubEnv('DEV', dev);
  vi.stubEnv('VITE_API_URL', url);
  return import('./config');
}

describe('shared VITE_API_URL config', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('defaults to /api and keeps same-origin requests unchanged', async () => {
    const config = await loadConfig(undefined);
    expect(config.API_BASE).toBe('/api');
    expect(config.IS_CROSS_ORIGIN_API).toBe(false);
    expect(config.API_CREDENTIALS).toBe('same-origin');
    expect(config.apiUrl('/api/stock')).toBe('/api/stock');
    expect(config.assetUrl('/uploads/photo.jpg')).toBe('/uploads/photo.jpg');
  });

  it('resolves an absolute backend URL for both website and admin calls', async () => {
    const config = await loadConfig('https://backend.example/api/');
    expect(config.API_BASE).toBe('https://backend.example/api');
    expect(config.API_ORIGIN).toBe('https://backend.example');
    expect(config.IS_CROSS_ORIGIN_API).toBe(true);
    expect(config.API_CREDENTIALS).toBe('include');
    expect(config.apiUrl('/api/profile')).toBe('https://backend.example/api/profile');
    expect(config.apiUrl('/api/admin/stock/publish')).toBe('https://backend.example/api/admin/stock/publish');
    expect(config.assetUrl('/uploads/photo.jpg')).toBe('https://backend.example/uploads/photo.jpg');
    expect(config.assetUrl('https://cdn.example/photo.jpg')).toBe('https://cdn.example/photo.jpg');
  });

  it('goes through the dev proxy in development, whatever the backend URL is', async () => {
    const config = await loadConfig('https://backend.example/api', true);
    expect(config.apiUrl('/api/stock')).toBe('/api/stock');
    expect(config.assetUrl('/uploads/photo.jpg')).toBe('/uploads/photo.jpg');
  });

  it('leaves credentials same-origin for an absolute URL on the site origin', async () => {
    const config = await loadConfig(`${window.location.origin}/api`);
    expect(config.IS_CROSS_ORIGIN_API).toBe(false);
    expect(config.API_CREDENTIALS).toBe('same-origin');
    expect(config.apiUrl('/api/qr')).toBe(`${window.location.origin}/api/qr`);
  });

  it('builds a cache-busted QR URL that carries the live site origin', async () => {
    const config = await loadConfig('https://backend.example/api');
    expect(config.qrUrl()).toBe(
      `https://backend.example/api/qr?site=${encodeURIComponent(window.location.origin)}`,
    );
  });

  it('stores the admin Bearer token and attaches it to headers', async () => {
    sessionStorage.clear();
    const config = await loadConfig('https://backend.example/api');
    expect(config.getAdminToken()).toBeNull();
    config.setAdminToken('signed-token');
    expect(config.getAdminToken()).toBe('signed-token');
    const headers = new Headers();
    config.addAuthHeader(headers);
    expect(headers.get('Authorization')).toBe('Bearer signed-token');
    config.clearAdminToken();
    expect(config.getAdminToken()).toBeNull();
    expect(new Headers().get('Authorization')).toBeNull();
  });
});
