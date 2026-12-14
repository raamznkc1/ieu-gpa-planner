/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Geliştirirken /api isteklerini Spring Boot'a yönlendir
    proxy: { '/api': 'http://localhost:8080' },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    // Bir testte birkaç findBy art arda beklenebilir (bkz. test-setup.ts)
    testTimeout: 30_000,
  },
});
