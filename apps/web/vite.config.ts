import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => ({
  plugins: [react(), mode === 'tauri' && {
    name: 'tauri-ipc',
    transformIndexHtml: html => html.replace("connect-src 'self'", "connect-src 'self' ipc: http://ipc.localhost"),
  }],
  base: './',
  build: { outDir: mode === 'tauri' ? 'dist-tauri' : 'dist' },
  server: { port: 5174, strictPort: true },
}));
