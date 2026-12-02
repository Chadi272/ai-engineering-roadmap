import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// base './' keeps every asset path relative, so the built app works from any folder or sub-path.
// That matters on GitHub Pages, where the app is served from /ai-engineering-roadmap/ rather than
// the root: the service worker registers at './sw.js' and so takes that folder as its scope.
export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'],
      manifest: {
        name: 'AI Engineering Roadmap',
        short_name: 'AI Roadmap',
        description: 'A game that teaches AI engineering. By Chadi Ghosn.',
        theme_color: '#534AB7',
        background_color: '#141318',
        display: 'standalone',
        orientation: 'any',
        start_url: './',
        scope: './',
        // Pins the installed app's identity, so a later move does not create a second install.
        id: './',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      // The whole course is bundled, so the main chunk is a few megabytes.
      // Raise the precache limit so the app still works fully offline.
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        maximumFileSizeToCacheInBytes: 12 * 1024 * 1024,
      },
    }),
  ],
})
