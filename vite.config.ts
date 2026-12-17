import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { getPrerenderRoutes, prerenderRouteHtml } from './src/utils/prerenderHtml';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
          'og-image.png',
        ],
        manifest: {
          id: '/',
          name: 'dailyglobe.nl — Daily Geography Games & Spoor-dle',
          short_name: 'DailyGlobe',
          description:
            'Play 20 daily geography & Dutch rail puzzles including Spoor-dle, World Landmarks, NL Provincies, NL Wateren, 197 Flags Quiz, Atlas Passport, Mini Daily 5, Archive, and Friend Challenges.',
          lang: 'nl',
          dir: 'ltr',
          theme_color: '#003082',
          background_color: '#F7F8FA',
          display: 'standalone',
          display_override: ['window-controls-overlay', 'standalone', 'minimal-ui'],
          orientation: 'any',
          scope: '/',
          start_url: '/?source=pwa',
          categories: ['games', 'education', 'navigation'],
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
            {
              src: '/icon.svg',
              sizes: 'any',
              type: 'image/svg+xml',
              purpose: 'any',
            },
          ],
          shortcuts: [
            {
              name: 'Spoor-dle Vandaag',
              short_name: 'Spoor-dle',
              description: 'Speel direct de dagelijkse Nederlandse NS-treinpuzzel',
              url: '/spoor-dle',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'Kleine Daily 5',
              short_name: 'Daily 5',
              description: 'Start de wisselende dagmix van 5 aardrijkskundespellen',
              url: '/kleine-daily',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'Archiefkalender',
              short_name: 'Archief',
              description: 'Speel gemiste dagpuzzels terug in het archief',
              url: '/archief',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'Speel met Vrienden',
              short_name: 'Vrienden',
              description: 'Daag vrienden uit met een directe link voor alle 20 spellen',
              url: '/vrienden',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          navigateFallback: 'index.html',
          navigateFallbackDenylist: [
            /^\/api\//,
            /^\/ws/,
            /^\/robots\.txt$/,
            /^\/sitemap\.xml$/,
            /^\/llms(-full)?\.txt$/,
            /^\/\.well-known\//,
          ],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-stylesheets',
                expiration: {
                  maxEntries: 12,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-webfonts',
                expiration: {
                  maxEntries: 20,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/(service\.pdok\.nl|[a-c]\.tile\.openstreetmap\.org|[a-d]\.basemaps\.cartocdn\.com)\/.*/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'map-tiles-cache-v4',
                expiration: {
                  maxEntries: 240,
                  maxAgeSeconds: 60 * 60 * 24 * 14,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
      // Copies src/assets into dist/ and creates dist/404.html SPA fallback for GitHub Pages / static hosts
      {
        name: 'copy-unbundled-src-assets-and-static-404',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
          const distIndex = path.join(distDir, 'index.html');
          const dist404 = path.join(distDir, '404.html');
          if (fs.existsSync(distIndex)) {
            const templateHtml = fs.readFileSync(distIndex, 'utf-8');
            fs.copyFileSync(distIndex, dist404);

            // Generate static pre-rendered HTML pages for every game & flagship route
            for (const routePath of getPrerenderRoutes()) {
              const slug = routePath.replace(/^\/+|\/+$/g, '');
              if (!slug) continue;
              const routeDir = path.join(distDir, slug);
              fs.mkdirSync(routeDir, { recursive: true });
              const rendered = prerenderRouteHtml(templateHtml, routePath, 'nl');
              fs.writeFileSync(path.join(routeDir, 'index.html'), rendered, 'utf-8');
            }
          }
        },
      },
    ],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('spoordleRoutesData')) return 'spoordle-routes';
            if (id.includes('world-atlas') || id.includes('topojson-client') || id.includes('d3-geo')) {
              return 'geo-maps';
            }
            if (id.includes('leaflet')) return 'leaflet-vendor';
            if (id.includes('node_modules/react') || id.includes('node_modules/lucide-react')) {
              return 'react-vendor';
            }
            return undefined;
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
