import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'https://bajrangmedical-1.onrender.com', changeOrigin: true },
      '/uploads': { target: 'https://bajrangmedical-1.onrender.com', changeOrigin: true },
    },
  },
  preview: {
    port: 4173,
    proxy: {
      '/api': { target: 'https://bajrangmedical-1.onrender.com', changeOrigin: true },
      '/uploads': { target: 'https://bajrangmedical-1.onrender.com', changeOrigin: true },
    },
  },
  build: { outDir: 'dist', sourcemap: false },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    globals: true,
  },
});
