import { config } from 'dotenv';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Load the monorepo root .env regardless of which workspace npm was invoked from.
config({ path: resolve(fileURLToPath(new URL('../../../', import.meta.url)), '.env') });
