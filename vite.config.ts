import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  // Zyn Server's http profile (Zyn.API launchSettings.json). Zyn Server serves its routes from the root
  // (POST /sign-in), so the portal's /api prefix is stripped on the way through.
  server: { proxy: { '/api': { target: 'http://localhost:8080', rewrite: (path) => path.replace(/^\/api/, '') } } },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Zyn',
        short_name: 'Zyn',
        description: 'Manage and reach Zyn Agent devices through Zyn Server.',
        start_url: '/dashboard',
        scope: '/',
        display: 'standalone',
        // The splash draws the icon over this colour; matching the icon's tile (its orange middle stop) keeps it from
        // showing as a box.
        background_color: '#f97316',
        theme_color: '#ffffff',
        // "any" icons are rounded with transparent corners (desktop installs show them as they are); the maskable one
        // is full-bleed, because Android cuts it to the launcher's own shape and baked-in corners would show gaps.
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Zyn Server routes on the same origin must reach the server, not the SPA shell.
        navigateFallbackDenylist: [/^\/api\//, /^\/ws\//, /^\/web\//],
      },
    }),
  ],
})
