import '../config/dotenv.js';
import { hashPassword } from '../auth.js';
import { loadEnv } from '../config/env.js';
import { connectStore } from '../db.js';

async function main() {
  const env = loadEnv();
  if (env.USE_MEMORY_DB === 'true') {
    throw new Error('seed:admin requires MongoDB (USE_MEMORY_DB cannot persist admins)');
  }
  const store = await connectStore(env);
  await store.upsertAdmin(env.ADMIN_EMAIL, await hashPassword(env.ADMIN_PASSWORD));
  console.log(`Admin ready: ${env.ADMIN_EMAIL}`);
  process.exit(0);
}

main().catch((err) => {
  console.error('seed:admin failed:', err);
  process.exit(1);
});
