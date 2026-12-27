import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Root .env files serve both server and client; website and Admin share VITE_API_URL.
const envDir = fileURLToPath(new URL('..', import.meta.url));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, envDir, ['VITE_', 'PORT']);
  const apiUrl = env.VITE_API_URL?.trim() || '/api';
  if (!/^(https?:\/\/|\/)/.test(apiUrl)) throw new Error(`VITE_API_URL must start with http://, https:// or /: ${apiUrl}`);
  // The dev server forwards /api to VITE_API_URL, so any backend works locally without CORS. /api means the local backend.
  const target = apiUrl.startsWith('/') ? `http://localhost:${env.PORT || 4000}` : new URL(apiUrl).origin;
  console.log(`Backend: ${apiUrl.startsWith('/') ? `${apiUrl} (dev: ${target})` : target}`);
  const proxy = {
    '/api': { target, changeOrigin: true },
    '/uploads': { target, changeOrigin: true },
  };
  return {
    plugins: [react()],
    envDir,
    server: { port: 5173, proxy },
    preview: { port: 4173, proxy },
    build: { outDir: 'dist', sourcemap: false },
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      globals: true,
    },
  };
});
