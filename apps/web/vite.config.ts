import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import vue from '@vitejs/plugin-vue';

// Общий пакет собирается в CommonJS для Nest, поэтому браузер берёт исходники напрямую.
const sharedEntry = fileURLToPath(new URL('../../packages/shared/src/index.ts', import.meta.url));

// Слои FSD: импорт только сверху вниз, кросс-слайсовые импорты — через публичный index.ts.
const fsdAlias = (layer: string): string =>
  fileURLToPath(new URL(`./src/${layer}`, import.meta.url));

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@pigeon/shared': sharedEntry,
      '@app': fsdAlias('app'),
      '@processes': fsdAlias('processes'),
      '@pages': fsdAlias('pages'),
      '@widgets': fsdAlias('widgets'),
      '@features': fsdAlias('features'),
      '@entities': fsdAlias('entities'),
      '@shared': fsdAlias('shared'),
    },
  },
  server: {
    port: 5174,
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.spec.ts'],
  },
});
