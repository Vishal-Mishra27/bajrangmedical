import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// Same order as server/src/config/dotenv.ts: the environment's own file wins over .env.
dotenv.config({ path: [join(root, `.env.${process.env.NODE_ENV || 'development'}`), join(root, '.env')] });

const dryRun = process.argv.includes('--dry-run');
const backupRoot = resolve(root, process.env.BACKUP_DIR || './backups');
const retainDays = Number(process.env.BACKUP_RETAIN_DAYS || '30');
const uri = process.env.MONGODB_URI;
const uploadDir = resolve(root, process.env.UPLOAD_DIR || './uploads');
const shopConfig = join(root, 'server/config/shop.json');

if (!uri) {
  console.error('MONGODB_URI is not set. Add it to .env');
  process.exit(1);
}
if (!Number.isInteger(retainDays) || retainDays < 1) {
  console.error('BACKUP_RETAIN_DAYS must be a positive integer');
  process.exit(1);
}

const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const target = join(backupRoot, `backup-${stamp}`);

function run(command, args) {
  if (dryRun) {
    console.log(`[dry-run] ${command} ${args.join(' ')}`);
    return { status: 0 };
  }
  return spawnSync(command, args, { stdio: 'inherit', shell: process.platform === 'win32' });
}

function copyDir(src, dest) {
  if (!existsSync(src)) return 0;
  mkdirSync(dest, { recursive: true });
  let count = 0;
  for (const entry of readdirSync(src)) {
    const from = join(src, entry);
    const to = join(dest, entry);
    if (statSync(from).isDirectory()) count += copyDir(from, to);
    else { copyFileSync(from, to); count += 1; }
  }
  return count;
}

console.log(`Starting ${dryRun ? 'dry-run ' : ''}backup at ${new Date().toISOString()}`);
if (!dryRun) mkdirSync(target, { recursive: true });

// 1. MongoDB dump (compressed archive). Requires mongodb-database-tools on the host.
const archive = join(target, 'database.gz');
const dump = run('mongodump', ['--uri', uri, '--archive=' + archive, '--gzip']);
if (dump.status !== 0) {
  console.error('mongodump failed. Install mongodb-database-tools and check MONGODB_URI.');
  process.exit(1);
}

// 2. Uploaded pharmacist photos and owner shop config.
if (dryRun) {
  console.log(`[dry-run] copy ${uploadDir} -> ${join(target, 'uploads')}`);
  console.log(`[dry-run] copy ${shopConfig} -> ${join(target, 'shop.json')}`);
} else {
  const files = copyDir(uploadDir, join(target, 'uploads'));
  console.log(`Copied ${files} upload file(s).`);
  if (existsSync(shopConfig)) copyFileSync(shopConfig, join(target, 'shop.json'));
}

// 3. Retention: remove backup folders older than retainDays.
if (!dryRun && existsSync(backupRoot)) {
  const cutoff = Date.now() - retainDays * 24 * 60 * 60 * 1000;
  for (const entry of readdirSync(backupRoot)) {
    const full = join(backupRoot, entry);
    if (!entry.startsWith('backup-') || !statSync(full).isDirectory()) continue;
    if (statSync(full).mtimeMs < cutoff) {
      rmSync(full, { recursive: true, force: true });
      console.log(`Removed expired backup: ${entry}`);
    }
  }
}

console.log(dryRun ? 'Dry-run complete (nothing written).' : `Backup complete: ${target}`);
