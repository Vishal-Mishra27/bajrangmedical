import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from './app.js';
import { hashPassword } from './auth.js';
import { loadContent } from './config/content.js';
import { loadEnv } from './config/env.js';
import { isExpired, parseStockFile, toPublishedItem } from './stock.js';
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

async function loggedInAgent() {
  const agent = request.agent(app);
  const init = await agent.get('/api/health');
  const cookies = init.headers['set-cookie'] as unknown as string[];
  const csrf = cookies.find((c) => c.startsWith('pharmacy_csrf='))!.split(';')[0].split('=')[1];
  await agent.post('/api/auth/login')
    .set('x-csrf-token', csrf)
    .send({ email: 'admin@example.com', password: 'password123' })
    .expect(200);
  return { agent, csrf };
}

beforeEach(async () => {
  store = new MemoryStore();
  await store.ensureSeeded(loadContent());
  await store.upsertAdmin('admin@example.com', await hashPassword('password123'));
  app = createApp(env, store);
});

describe('Phase 3 – stock logic', () => {
  it('marks expired items out of stock', () => {
    expect(isExpired('2020-01')).toBe(true);
    expect(isExpired('2999-12')).toBe(false);
    const published = toPublishedItem({
      id: '1', brand: 'Sample', salt: 'Salt', strength: '10 mg', form: 'Tablet',
      pack: '10', manufacturer: 'Mfg', quantity: 50, expiry: '2020-01', inStock: true,
    });
    expect(published.inStock).toBe(false);
    expect(published).not.toHaveProperty('quantity');
    expect(published).not.toHaveProperty('expiry');
  });

  it('parses CSV import with row-level errors and escapes formula cells', () => {
    const csv = [
      'Brand,Salt,Strength,Form,Pack,Manufacturer,Quantity,Expiry,In Stock',
      '=SUM(A1),Salt A,10 mg,Tablet,10,Mfg,50,2029-01,Yes',
      'Item B,,20 mg,Syrup,100 ml,Mfg,10,2029-01,No',
      'Item C,Salt C,30 mg,Tablet,10,Mfg,5,2029-01,Yes',
      'Item C,Salt C,30 mg,Tablet,10,Mfg,5,2029-01,Yes',
    ].join('\n');
    const preview = parseStockFile(Buffer.from(csv), 'stock.csv');
    expect(preview.validRows).toHaveLength(3);
    expect(preview.validRows[0].brand).toBe("'=SUM(A1)");
    expect(preview.validRows[1].inStock).toBe(false);
    expect(preview.errors.map((e) => e.row)).toEqual([5]);
    expect(preview.errors.some((e) => e.message.includes('Duplicate'))).toBe(true);
  });
});

describe('Phase 3 – stock API', () => {
  it('keeps draft edits private until Publish and never exposes quantity', async () => {
    const { agent, csrf } = await loggedInAgent();

    const created = await agent.post('/api/admin/stock')
      .set('x-csrf-token', csrf)
      .send({ brand: 'Brand X', salt: 'Salt X', strength: '10 mg', form: 'Tablet', quantity: 77, expiry: '2030-01' })
      .expect(201);
    const publicBefore = await request(app).get('/api/stock').expect(200);
    expect(publicBefore.body.total).toBe(0);

    await agent.post('/api/admin/stock/publish').set('x-csrf-token', csrf).expect(200);
    const after = await request(app).get('/api/stock?q=Brand%20X').expect(200);
    expect(after.body.total).toBe(1);
    expect(after.body.items[0].brand).toBe('Brand X');
    expect(after.body.items[0]).not.toHaveProperty('quantity');
    expect(after.body.items[0]).not.toHaveProperty('expiry');

    // Draft edit must not affect public until next publish
    await agent.patch(`/api/admin/stock/${created.body.id}`)
      .set('x-csrf-token', csrf)
      .send({ inStock: false })
      .expect(200);
    const publicStillOld = await request(app).get('/api/stock').expect(200);
    expect(publicStillOld.body.items[0].inStock).toBe(true);

    await agent.post('/api/admin/stock/publish').set('x-csrf-token', csrf).expect(200);
    const publicNew = await request(app).get('/api/stock').expect(200);
    expect(publicNew.body.items[0].inStock).toBe(false);

    const snapshots = await agent.get('/api/admin/snapshots').expect(200);
    expect(snapshots.body).toHaveLength(2);
    expect(snapshots.body.filter((s: { isCurrent: boolean }) => s.isCurrent)).toHaveLength(1);

    const meta = await request(app).get('/api/stock/meta').expect(200);
    expect(meta.body.version).toBe(2);
    expect(meta.body.updatedOn).toBeTruthy();

    const pdf = await request(app).get('/api/stock/pdf').expect(200);
    expect(pdf.headers['content-type']).toContain('application/pdf');
    expect(pdf.body.subarray(0, 4).toString()).toBe('%PDF');
  });

  it('previews import errors and confirms only valid rows', async () => {
    const { agent, csrf } = await loggedInAgent();
    const csv = 'Brand,Strength,Form,Salt\nGood Item,10 mg,Tablet,Salt A\n,10 mg,Tablet,Salt B\n';
    const preview = await agent.post('/api/admin/stock/import')
      .set('x-csrf-token', csrf)
      .attach('file', Buffer.from(csv), 'sample.csv')
      .expect(200);
    expect(preview.body.validRows).toHaveLength(1);
    expect(preview.body.errors).toHaveLength(1);
    expect(preview.body.errors[0].row).toBe(3);

    await agent.post('/api/admin/stock/import/confirm')
      .set('x-csrf-token', csrf)
      .send({ mode: 'merge', items: preview.body.validRows })
      .expect(200);
    expect((await agent.get('/api/admin/stock').expect(200)).body).toHaveLength(1);

    const template = await agent.get('/api/admin/stock/import/template').expect(200);
    expect(template.text).toContain('brand,salt,strength,form');
  });

  it('requires auth on publish and import', async () => {
    await request(app).post('/api/admin/stock/publish').expect(401);
    await request(app).post('/api/admin/stock/import').attach('file', Buffer.from('Brand\nA'), 'a.csv').expect(401);
  });
});
