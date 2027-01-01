import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from './app.js';
import { loadContent } from './config/content.js';
import { loadEnv } from './config/env.js';
import { restoreUploads, uploadDir } from './config/uploads.js';
import { MemoryStore } from './store/memory.js';

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

const tempDir = mkdtempSync(join(tmpdir(), 'pharmacy-uploads-'));
const env = loadEnv({
  NODE_ENV: 'test',
  SESSION_SECRET: 'test-session-secret-123456',
  CSRF_SECRET: 'test-csrf-secret-123456',
  ADMIN_EMAIL: 'admin@example.com',
  ADMIN_PASSWORD: 'password123',
  UPLOAD_DIR: tempDir,
});

let store: MemoryStore;
let app: ReturnType<typeof createApp>;
let token: string;

afterAll(() => rmSync(tempDir, { recursive: true, force: true }));

beforeEach(async () => {
  store = new MemoryStore();
  await store.ensureSeeded(loadContent());
  await store.upsertAdmin('admin@example.com', 'password123');
  app = createApp(env, store);
  const login = await request(app).post('/api/auth/login')
    .send({ email: 'admin@example.com', password: 'password123' })
    .expect(200);
  token = login.body.token as string;
});

describe('Backend upload folder', () => {
  it('stores the image file in the backend folder and serves it cross-origin', async () => {
    const uploaded = await request(app).post('/api/admin/upload/image')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', PNG, { filename: 'logo.png', contentType: 'image/png' })
      .expect(200);
    const url = uploaded.body.url as string;
    expect(url).toMatch(/^\/uploads\/image-[0-9a-f-]+\.png$/);
    expect(existsSync(resolve(uploadDir(env), url.replace('/uploads/', '')))).toBe(true);
    expect(await store.getUploadBlob(url.replace('/uploads/', ''))).not.toBeNull();

    const served = await request(app).get(url)
      .set('Origin', 'https://www.bajrangmedical.com')
      .expect(200);
    expect(served.headers['content-type']).toBe('image/png');
    expect(served.headers['cross-origin-resource-policy']).toBe('cross-origin');
    expect(served.headers['access-control-allow-origin']).toBe('https://www.bajrangmedical.com');
  });

  it('restores uploaded files into the folder after a deploy wipes local disk', async () => {
    const uploaded = await request(app).post('/api/admin/upload/image')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', PNG, { filename: 'photo.png', contentType: 'image/png' })
      .expect(200);
    const filename = (uploaded.body.url as string).replace('/uploads/', '');
    const path = resolve(uploadDir(env), filename);
    rmSync(path);
    expect(existsSync(path)).toBe(false);

    await request(app).get(`/uploads/${filename}`).expect(200);
    expect(existsSync(path)).toBe(true);

    rmSync(path);
    const restored = await restoreUploads(env, store);
    expect(restored).toBeGreaterThanOrEqual(1);
    expect(existsSync(path)).toBe(true);
  });

  it('lists uploaded files for Admin and keeps pharmacist photo upload working', async () => {
    await request(app).post('/api/admin/upload/image')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', PNG, { filename: 'banner.png', contentType: 'image/png' })
      .expect(200);
    const list = await request(app).get('/api/admin/uploads')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(list.body.files.length).toBeGreaterThanOrEqual(1);
    expect(list.body.files[0].url).toMatch(/^\/uploads\/image-/);

    const pharmacists = await request(app).get('/api/pharmacists').expect(200);
    const photo = await request(app).post(`/api/admin/pharmacists/${pharmacists.body[0].id}/photo`)
      .set('Authorization', `Bearer ${token}`)
      .attach('photo', PNG, { filename: 'doctor.png', contentType: 'image/png' })
      .expect(200);
    expect(photo.body.photoUrl).toMatch(/^\/uploads\/image-/);
    await request(app).get(photo.body.photoUrl).expect(200);
  });

  it('rejects invalid types and files over 1 MB', async () => {
    const badType = await request(app).post('/api/admin/upload/image')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', Buffer.from('not an image'), { filename: 'x.gif', contentType: 'image/gif' })
      .expect(400);
    expect(badType.body.error).toBe('Only JPG and PNG photos are accepted');

    const tooLarge = await request(app).post('/api/admin/upload/image')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', Buffer.alloc(1024 * 1024 + 1, 1), { filename: 'big.png', contentType: 'image/png' })
      .expect(400);
    expect(tooLarge.body.error).toBe('File too large');
  });

  it('does not serve unsafe filenames', async () => {
    await request(app).get('/uploads/..%2F.env').expect(404);
    await request(app).get('/uploads/evil.txt').expect(404);
  });
});
