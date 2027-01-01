import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  MONGODB_URI: z.string().optional(),
  USE_MEMORY_DB: z.enum(['true', 'false']).default('false'),
  SESSION_SECRET: z.string().min(16).default('dev-only-session-secret-change-me'),
  CSRF_SECRET: z.string().min(16).default('dev-only-csrf-secret-change-me'),
  ADMIN_EMAIL: z.string().email().default('admin@example.com'),
  ADMIN_PASSWORD: z.string().min(8).default('change-me-strong'),
  PUBLIC_SITE_URL: z.string().url().default('https://www.bajrangmedical.com/'),
  // Set true when the client uses an absolute VITE_API_URL pointing to a separate backend origin.
  CROSS_ORIGIN_API: z.enum(['true', 'false']).default('false'),
  UPLOAD_DIR: z.string().default('./uploads'),
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    throw new Error('Invalid environment: ' + parsed.error.issues.map((i) => i.path.join('.')).join(', '));
  }
  const env = parsed.data;
  if (env.NODE_ENV === 'production') {
    for (const key of ['SESSION_SECRET', 'CSRF_SECRET', 'ADMIN_PASSWORD'] as const) {
      const value = source[key];
      if (!value || value.startsWith('dev-only') || value === 'change-me-strong') {
        throw new Error(`Set a strong ${key} in .env before running in production`);
      }
    }
    if (env.USE_MEMORY_DB === 'true') {
      throw new Error('USE_MEMORY_DB is development only');
    }
  }
  return env;
}
