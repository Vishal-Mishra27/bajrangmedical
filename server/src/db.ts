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
    console.warn('MongoDB NOT connected: USE_MEMORY_DB=true, data is lost on restart');
    return store;
  }
  if (!env.MONGODB_URI) throw new Error(`MONGODB_URI is not set for ${env.NODE_ENV}`);
  try {
    await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 10_000 });
  } catch (err) {
    throw new Error(`MongoDB connection failed: ${(err as Error).message}`, { cause: err });
  }
  const { connection } = mongoose;
  console.log(`MongoDB connected: ${connection.host}/${connection.name} (${env.NODE_ENV})`);
  connection.on('error', (err: Error) => console.error('MongoDB error:', err.message));
  connection.on('disconnected', () => console.error('MongoDB disconnected'));
  connection.on('reconnected', () => console.log('MongoDB reconnected'));
  const store = new MongoStore();
  await store.ensureSeeded(content);
  return store;
}
