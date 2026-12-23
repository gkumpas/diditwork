import { defineConfig } from 'vitest/config';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // Practice shop files (src/practice/files) are imported as raw text, inline data or download URLs.
  assetsInclude: ["**/*.xlsx", "**/*.csv"],
  build: {
    rollupOptions: {
      output: {
        chunkFileNames: (chunk) =>
          chunk.facadeModuleId?.includes('/src/practice/files/') ? 'assets/practice-[name]-[hash].js' : 'assets/[name]-[hash].js',
      },
    },
  },
  plugins: [
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['icon.svg'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,wasm,svg,png,ico,webmanifest}'],
        // Practice shop data loads only when someone opens a shop; keep it out of the install.
        globIgnores: ['**/assets/practice-*'],
        navigateFallback: 'index.html',
      },
      manifest: {
        name: 'Did It Work?',
        short_name: 'Did It Work',
        lang: 'en',
        start_url: './',
        display: 'standalone',
        // Colors match --accent and --page in src/ui/styles.css.
        theme_color: '#0d7a6e',
        background_color: '#f8f9fb',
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
