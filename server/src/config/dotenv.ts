import { config } from 'dotenv';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Monorepo root, regardless of which workspace npm was invoked from.
const root = fileURLToPath(new URL('../../../', import.meta.url));

// Host variables win, then .env.<development|test|production>, then .env (same order as Vite).
config({ path: [resolve(root, `.env.${process.env.NODE_ENV || 'development'}`), resolve(root, '.env')] });
