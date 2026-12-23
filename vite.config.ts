import { defineConfig } from 'vitest/config';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['icon.svg'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,wasm,svg,png,ico,webmanifest}'],
        navigateFallback: 'index.html',
      },
      manifest: {
        name: 'Did It Work?',
        short_name: 'Did It Work',
        lang: 'en',
        start_url: './',
        display: 'standalone',
        // Colors match --accent and --page in src/ui/styles.css.
        theme_color: '#1a5fb4',
        background_color: '#f6f4ef',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
    }),
  ],
  test: {
    maxWorkers: 2,
    minWorkers: 1,
    // Default is node. UI tests opt in with a "// @vitest-environment happy-dom" docblock (jsdom hangs on this machine).
    environment: 'node',
  },
});
