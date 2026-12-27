import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import mongoose from 'mongoose';
import { loadContent } from './config/content.js';
import type { Env } from './config/env.js';
import { MemoryStore } from './store/memory.js';
import { MongoStore } from './store/mongo.js';
import type { Store } from './store/types.js';

export const SERVER_ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));

export async function connectStore(env: Env): Promise<Store> {
  const content = loadContent(SERVER_ROOT);
  if (env.USE_MEMORY_DB === 'true') {
    const store = new MemoryStore();
    await store.ensureSeeded(content);
    return store;
  }
  await mongoose.connect(env.MONGODB_URI);
  const store = new MongoStore();
  await store.ensureSeeded(content);
  return store;
}
