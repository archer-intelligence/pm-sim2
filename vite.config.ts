import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Relative base: the build is served from inside a claude.ai artifact.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { target: 'es2022', sourcemap: false },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
});
