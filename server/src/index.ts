import './config/dotenv.js';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import express from 'express';
import { createApp } from './app.js';
import { loadEnv } from './config/env.js';
import { ensureUploadDir, restoreUploads } from './config/uploads.js';
import { connectStore, SERVER_ROOT } from './db.js';
import { seedDevStock } from './scripts/seedDev.js';

async function main() {
  const env = loadEnv();
  const store = await connectStore(env);
  if (env.NODE_ENV === 'development' && env.USE_MEMORY_DB === 'true') {
    await store.upsertAdmin(env.ADMIN_EMAIL, env.ADMIN_PASSWORD);
    const snapshot = await store.getLatestSnapshot();
    if (!snapshot) await seedDevStock(store);
  }
  const app = createApp(env, store);

  ensureUploadDir(env);
  const restored = await restoreUploads(env, store);
  if (restored > 0) console.log(`Restored ${restored} uploaded image(s) into ${env.UPLOAD_DIR}`);

  const clientDist = resolve(SERVER_ROOT, '../client/dist');
  if (env.NODE_ENV === 'production' && existsSync(clientDist)) {
    app.use(express.static(clientDist, { index: false }));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
      res.sendFile(resolve(clientDist, 'index.html'));
    });
  }

  app.listen(env.PORT, () => {
    console.log(`Pharmacy API listening on http://127.0.0.1:${env.PORT} (${env.USE_MEMORY_DB === 'true' ? 'memory store (dev)' : 'MongoDB'})`);
  });
}

main().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
