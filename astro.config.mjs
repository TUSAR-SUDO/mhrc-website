// @ts-check
import { defineConfig, sharpImageService } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// Update `site` once the client confirms the exact domain.
export default defineConfig({
  site: 'https://www.mooneyehospital.com',
  output: 'static',
  devToolbar: { enabled: false },
  integrations: [react(), sitemap()],
  vite: {
    plugins: [tailwindcss()],
    build: {
      // The Three.js engine is split into its own lazy chunk (509 KB minified, ~130 KB gzip)
      // and only loads when the 3D Eye Optics tab opens, so it does not delay first load.
      chunkSizeWarningLimit: 550,
      rollupOptions: {
        output: {
          // Keep the lazy-loaded 3D engine in its own cacheable chunk.
          manualChunks(id) {
            if (id.includes('node_modules/three')) return 'three';
          },
        },
      },
    },
  },
  image: {
    service: sharpImageService(),
  },
});
