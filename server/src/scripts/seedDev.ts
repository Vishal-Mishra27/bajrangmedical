import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashPassword } from '../auth.js';
import { loadEnv } from '../config/env.js';
import { connectStore } from '../db.js';
import { toPublishedItem } from '../stock.js';
import type { Store, StockItemInput } from '../store/types.js';

/** Development-only preview data. Never run against a production database. */
const DUMMY_STOCK: StockItemInput[] = [
  { brand: 'DUMMY SAMPLE A', salt: 'SAMPLE COMPOSITION 1', strength: '500 mg', form: 'Tablet', pack: '15', manufacturer: 'SAMPLE MANUFACTURER', quantity: 120, expiry: '2028-12', inStock: true },
  { brand: 'DUMMY SAMPLE B', salt: 'SAMPLE COMPOSITION 2', strength: '250 mg', form: 'Capsule', pack: '10', manufacturer: 'SAMPLE MANUFACTURER', quantity: 40, expiry: '2029-06', inStock: true },
  { brand: 'DUMMY SAMPLE C', salt: 'SAMPLE COMPOSITION 3', strength: '100 mg', form: 'Syrup', pack: '100 ml', manufacturer: 'SAMPLE MANUFACTURER', quantity: 0, expiry: '2029-01', inStock: false },
  { brand: 'DUMMY SAMPLE D', salt: 'SAMPLE COMPOSITION 4', strength: '50 mg', form: 'Tablet', pack: '30', manufacturer: 'SAMPLE MANUFACTURER', quantity: 90, expiry: '2027-03', inStock: true },
  { brand: 'DUMMY SAMPLE E', salt: 'SAMPLE COMPOSITION 5', strength: '5 mg', form: 'Injection', pack: '1 vial', manufacturer: 'SAMPLE MANUFACTURER', quantity: 15, expiry: '2028-08', inStock: true },
  { brand: 'DUMMY SAMPLE F', salt: 'SAMPLE COMPOSITION 6', strength: '200 mg', form: 'Cream', pack: '20 g', manufacturer: 'SAMPLE MANUFACTURER', quantity: 8, expiry: '2024-01', inStock: true }, // expired -> published out of stock
];

export async function seedDevStock(store: Store, publishedBy = 'dev-seed') {
  await store.upsertDraftMany(DUMMY_STOCK);
  const drafts = await store.listDraftStock();
  return store.publish(drafts.map(toPublishedItem), publishedBy);
}

async function main() {
  const env = loadEnv();
  if (env.NODE_ENV === 'production') throw new Error('seed:dev is development only');
  const store = await connectStore(env);
  await store.upsertAdmin(env.ADMIN_EMAIL, await hashPassword(env.ADMIN_PASSWORD));
  const snapshot = await seedDevStock(store);
  console.log(`Development sample data ready: ${snapshot.itemCount} dummy items, snapshot v${snapshot.version}`);
  process.exit(0);
}

// Only run as a CLI script; index.ts imports seedDevStock for dev preview seeding.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error('seed:dev failed:', err);
    process.exit(1);
  });
}
