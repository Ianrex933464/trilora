import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

declare const process: { env: Record<string, string | undefined> };

// The website talks to the independent TRILORA API. In development Vite proxies
// /api, /downloads and /uploads to server/index.mjs. In production set
// VITE_API_BASE=https://api.trilora.example/api/v1 (or use a reverse proxy).
const apiTarget = process.env.TRILORA_API_TARGET || 'http://127.0.0.1:8787';
const proxy = {
  '/api': { target: apiTarget, changeOrigin: false },
  '/downloads': { target: apiTarget, changeOrigin: false },
  '/uploads': { target: apiTarget, changeOrigin: false },
};

export default defineConfig({
  plugins: [react()],
  // Keep the website build separate from dist/android (the published APK) so a
  // website build never deletes the mobile release files.
  build: {
    outDir: 'dist/web',
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    proxy,
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
    proxy,
  },
});
