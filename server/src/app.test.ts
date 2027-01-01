import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from './app.js';
import { loadContent } from './config/content.js';
import { loadEnv } from './config/env.js';
import { MemoryStore } from './store/memory.js';

const env = loadEnv({
  NODE_ENV: 'test',
  SESSION_SECRET: 'test-session-secret-123456',
  CSRF_SECRET: 'test-csrf-secret-123456',
  ADMIN_EMAIL: 'admin@example.com',
  ADMIN_PASSWORD: 'password123',
});

let store: MemoryStore;
let app: ReturnType<typeof createApp>;

beforeEach(async () => {
  store = new MemoryStore();
  await store.ensureSeeded(loadContent());
  await store.upsertAdmin('admin@example.com', 'password123');
  app = createApp(env, store);
});

describe('Phase 2 – public & auth API', () => {
  it('serves profile and pharmacists publicly', async () => {
    const profile = await request(app).get('/api/profile').expect(200);
    expect(profile.body.name).toBe('{{SHOP_NAME}}');
    expect(profile.body.form20).toBe('{{FORM20}}');
    const pharmacists = await request(app).get('/api/pharmacists').expect(200);
    expect(pharmacists.body).toHaveLength(2);
  });

  it('returns 401 on every admin route without login', async () => {
    const agent = request.agent(app);
    const health = await agent.get('/api/health').expect(200);
    const cookies = health.headers['set-cookie'] as unknown as string[];
    const csrf = cookies.find((c) => c.startsWith('pharmacy_csrf='))!.split(';')[0].split('=')[1];
    for (const [method, path] of [
      ['put', '/api/admin/profile'],
      ['get', '/api/admin/pharmacists'],
      ['post', '/api/admin/pharmacists'],
      ['patch', '/api/admin/pharmacists/x'],
      ['delete', '/api/admin/pharmacists/x'],
    ] as const) {
      const res = await agent[method](path).set('x-csrf-token', csrf).send({});
      expect(res.status, `${method.toUpperCase()} ${path}`).toBe(401);
    }
  });

  it('logs in without CSRF, requires CSRF for cookie writes, updates profile and logs out', async () => {
    const agent = request.agent(app);
    const login = await agent.post('/api/auth/login')
      .send({ email: 'admin@example.com', password: 'password123' })
      .expect(200);
    expect(login.body.ok).toBe(true);
    expect(typeof login.body.token).toBe('string');
    const cookies = login.headers['set-cookie'] as unknown as string[];
    const csrf = cookies.find((c) => c.startsWith('pharmacy_csrf='))!.split(';')[0].split('=')[1];

    await agent.put('/api/admin/profile').send({ name: 'No CSRF' }).expect(403);
    const me = await agent.get('/api/auth/me').expect(200);
    expect(me.body.authenticated).toBe(true);

    const bad = await agent.put('/api/admin/profile')
      .set('x-csrf-token', csrf)
      .send({ name: 'X', email: 'not-an-email' })
      .expect(400);
    expect(bad.body.error).toBe('Validation failed');

    const updated = await agent.put('/api/admin/profile')
      .set('x-csrf-token', csrf)
      .send({ name: 'Test Pharmacy', form20: '20/TEST' })
      .expect(200);
    expect(updated.body.name).toBe('Test Pharmacy');

    await agent.post('/api/auth/logout').set('x-csrf-token', csrf).expect(200);
    await agent.get('/api/auth/me').expect(200).expect((r) => expect(r.body.authenticated).toBe(false));
    await agent.put('/api/admin/profile').set('x-csrf-token', csrf).send({ name: 'Nope' }).expect(401);
  });

  it('supports Bearer auth from another domain with no cookies or CSRF token', async () => {
    const origin = 'https://pharmacy.vercel.app';
    const login = await request(app).post('/api/auth/login')
      .set('Origin', origin)
      .send({ email: 'admin@example.com', password: 'password123' })
      .expect(200);
    const { token } = login.body as { token: string };
    expect(token).toBeTruthy();

    const me = await request(app).get('/api/auth/me')
      .set('Origin', origin)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(me.body.authenticated).toBe(true);

    const updated = await request(app).put('/api/admin/profile')
      .set('Origin', origin)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Vercel Admin' })
      .expect(200);
    expect(updated.body.name).toBe('Vercel Admin');

    await request(app).post('/api/auth/logout')
      .set('Origin', origin)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    const after = await request(app).get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(after.body.authenticated).toBe(false);
  });

  it('keeps multiple admin sessions valid and logs out only the current session', async () => {
    const first = await request(app).post('/api/auth/login')
      .send({ email: 'admin@example.com', password: 'password123' })
      .expect(200);
    const second = await request(app).post('/api/auth/login')
      .send({ email: 'admin@example.com', password: 'password123' })
      .expect(200);
    const firstToken = first.body.token as string;
    const secondToken = second.body.token as string;

    await request(app).get('/api/auth/me').set('Authorization', `Bearer ${firstToken}`).expect(200)
      .expect((res) => expect(res.body.authenticated).toBe(true));
    await request(app).post('/api/auth/logout').set('Authorization', `Bearer ${firstToken}`).expect(200);
    await request(app).get('/api/auth/me').set('Authorization', `Bearer ${firstToken}`).expect(200)
      .expect((res) => expect(res.body.authenticated).toBe(false));
    await request(app).get('/api/auth/me').set('Authorization', `Bearer ${secondToken}`).expect(200)
      .expect((res) => expect(res.body.authenticated).toBe(true));
  });

  it('changes admin password and accepts the new password', async () => {
    const agent = request.agent(app);
    const login = await agent.post('/api/auth/login')
      .send({ email: 'admin@example.com', password: 'password123' })
      .expect(200);
    const csrf = (login.headers['set-cookie'] as unknown as string[])
      .find((c) => c.startsWith('pharmacy_csrf='))!.split(';')[0].split('=')[1];

    await agent.post('/api/admin/password')
      .set('x-csrf-token', csrf)
      .send({ currentPassword: 'wrong', newPassword: 'newpassword123' })
      .expect(400);

    const changed = await agent.post('/api/admin/password')
      .set('x-csrf-token', csrf)
      .send({ currentPassword: 'password123', newPassword: 'newpassword123' })
      .expect(200);
    expect(changed.body.ok).toBe(true);
    expect(typeof changed.body.token).toBe('string');

    await request(app).post('/api/auth/login')
      .send({ email: 'admin@example.com', password: 'password123' })
      .expect(401);
    await request(app).post('/api/auth/login')
      .send({ email: 'admin@example.com', password: 'newpassword123' })
      .expect(200);
  });
});

describe('CORS for all origins (separate backend host)', () => {
  const crossEnv = loadEnv({
    NODE_ENV: 'test',
    SESSION_SECRET: 'test-session-secret-123456',
    CSRF_SECRET: 'test-csrf-secret-123456',
    ADMIN_EMAIL: 'admin@example.com',
    ADMIN_PASSWORD: 'password123',
    PUBLIC_SITE_URL: 'https://shop.example',
    CROSS_ORIGIN_API: 'true',
  });

  it('answers preflight and reflects credentialed CORS headers for any origin', async () => {
    const app = createApp(env, new MemoryStore());
    for (const origin of ['https://shop.example', 'https://another-site.example', 'https://evil.example']) {
      const preflight = await request(app).options('/api/admin/stock')
        .set('Origin', origin)
        .set('Access-Control-Request-Method', 'PUT')
        .set('Access-Control-Request-Headers', 'content-type,x-csrf-token')
        .expect(204);
      expect(preflight.headers['access-control-allow-origin']).toBe(origin);
      expect(preflight.headers['access-control-allow-credentials']).toBe('true');
      expect(preflight.headers['access-control-allow-headers']).toContain('x-csrf-token');

      const health = await request(app).get('/api/health').set('Origin', origin).expect(200);
      expect(health.headers['access-control-allow-origin']).toBe(origin);
      expect(health.headers['access-control-allow-credentials']).toBe('true');
    }
  });

  it('lets the separately hosted client embed the QR image', async () => {
    const res = await request(createApp(crossEnv, new MemoryStore())).get('/api/qr').expect(200);
    expect(res.headers['cross-origin-resource-policy']).toBe('cross-origin');
    expect(res.headers['cache-control']).toBe('no-store');
  });

  it('encodes the live site origin passed by the client and ignores foreign origins', async () => {
    const qr = await import('qrcode');
    const app = createApp(crossEnv, new MemoryStore());
    const expected = await qr.default.toString('https://shop.example', {
      type: 'svg', errorCorrectionLevel: 'M', margin: 1, color: { dark: '#10241F', light: '#FFFFFF' },
    });
    const live = await request(app).get('/api/qr?site=https://shop.example').expect(200);
    expect(live.body.toString()).toBe(expected);

    const foreign = await request(app).get('/api/qr?site=https://evil.example').expect(200);
    expect(foreign.body.toString()).toBe(expected);
  });

  it('returns the CSRF token matching the cookie, since the client cannot read it cross-origin', async () => {
    const app = createApp(crossEnv, new MemoryStore());
    const first = await request(app).get('/api/health').expect(200);
    const cookie = (first.headers['set-cookie'] as unknown as string[])[0].split(';')[0];
    expect(cookie).toBe(`pharmacy_csrf=${first.body.csrfToken}`);
    const again = await request(app).get('/api/health').set('Cookie', cookie).expect(200);
    expect(again.body.csrfToken).toBe(first.body.csrfToken);
  });

  it('sets SameSite=None; Secure cookies for cross-origin sessions', async () => {
    const app = createApp(crossEnv, new MemoryStore());
    const res = await request(app).get('/api/health').expect(200);
    const cookies = res.headers['set-cookie'] as unknown as string[];
    expect(cookies.some((c) => c.startsWith('pharmacy_csrf=') && c.includes('SameSite=None') && c.includes('Secure'))).toBe(true);
  });
});

describe('Profile validation with uploaded images', () => {
  async function login() {
    const res = await request(app).post('/api/auth/login')
      .send({ email: 'admin@example.com', password: 'password123' })
      .expect(200);
    return res.body.token as string;
  }

  it('accepts an uploaded /uploads/ logo and empty optional email/mapUrl', async () => {
    const token = await login();
    const saved = await request(app).put('/api/admin/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Test Pharmacy', logo: '/uploads/image-1234.jpg', email: '', mapUrl: '', phone: '   ' })
      .expect(200);
    expect(saved.body.logo).toMatch(/^https?:\/\/[^/]+\/uploads\/image-1234\.jpg$/);
    expect(saved.body.email).toBe('');
  });

  it('still rejects invalid email and non-http external URLs', async () => {
    const token = await login();
    const bad = await request(app).put('/api/admin/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Test Pharmacy', email: '{{EMAIL}}', mapUrl: 'not-a-url' })
      .expect(400);
    expect(bad.body.error).toBe('Validation failed');
    expect(bad.body.issues.map((i: { path: string }) => i.path)).toEqual(expect.arrayContaining(['email', 'mapUrl']));
  });
});
