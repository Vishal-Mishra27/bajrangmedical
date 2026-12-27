import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from './app.js';
import { hashPassword } from './auth.js';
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
  await store.upsertAdmin('admin@example.com', await hashPassword('password123'));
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

  it('logs in, requires CSRF, updates profile and logs out', async () => {
    const agent = request.agent(app);
    const first = await agent.post('/api/auth/login')
      .send({ email: 'admin@example.com', password: 'password123' })
      .expect(403); // CSRF required
    const cookies = first.headers['set-cookie'] as unknown as string[];
    const csrf = cookies.find((c) => c.startsWith('pharmacy_csrf='))!.split(';')[0].split('=')[1];

    const login = await agent.post('/api/auth/login')
      .set('x-csrf-token', csrf)
      .send({ email: 'admin@example.com', password: 'password123' })
      .expect(200);
    expect(login.body.ok).toBe(true);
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
});
