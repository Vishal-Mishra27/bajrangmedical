import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Env } from './env.js';
import type { Store } from '../store/types.js';

/** Server package root, independent of the process working directory. */
export const SERVER_ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)));

export const SAFE_UPLOAD_NAME = /^image-[A-Za-z0-9._-]+\.(jpg|png)$/;

/** Physical upload folder inside the backend (default: server/uploads). */
export function uploadDir(env: Env): string {
  return resolve(SERVER_ROOT, env.UPLOAD_DIR);
}

export function ensureUploadDir(env: Env): string {
  const dir = uploadDir(env);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  return dir;
}

/** A zero-byte file is a broken restore from an earlier deploy, not a valid image. */
export function hasValidUploadFile(path: string): boolean {
  return existsSync(path) && statSync(path).size > 0;
}

/**
 * Render's local disk is wiped on each deploy/restart. Every uploaded file is also
 * mirrored in MongoDB, so this restores all files into the backend upload folder.
 */
export async function restoreUploads(env: Env, store: Store): Promise<number> {
  const dir = ensureUploadDir(env);
  const blobs = await store.listUploads();
  let restored = 0;
  for (const blob of blobs) {
    if (!SAFE_UPLOAD_NAME.test(blob.filename)) continue;
    const path = resolve(dir, blob.filename);
    if (!hasValidUploadFile(path) && blob.data.length > 0) {
      writeFileSync(path, blob.data);
      restored++;
    }
  }
  return restored;
}

export function writeUploadFile(env: Env, filename: string, data: Buffer): void {
  if (!SAFE_UPLOAD_NAME.test(filename)) throw new Error('Invalid upload filename');
  writeFileSync(resolve(ensureUploadDir(env), filename), data);
}
