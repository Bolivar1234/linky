import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Match the apps' tsconfig `jsx: react-jsx` so components render in tests.
  esbuild: { jsx: 'automatic' },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
