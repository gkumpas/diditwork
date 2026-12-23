import { defineConfig } from 'vitest/config';
import preact from '@preact/preset-vite';

export default defineConfig({
  plugins: [preact()],
  test: {
    maxWorkers: 2,
    minWorkers: 1,
    // Default is node. UI tests opt in with a "// @vitest-environment happy-dom" docblock (jsdom hangs on this machine).
    environment: 'node',
  },
});
