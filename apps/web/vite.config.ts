import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const api = 'http://localhost:3333';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    port: 5173,
    strictPort: true,
    // Site e API na mesma origem durante o desenvolvimento, como em produção.
    proxy: { '/api': api, '/api-docs': api },
  },
  test: {
    env: { TZ: 'America/Sao_Paulo' },
  },
});
