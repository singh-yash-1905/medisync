import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

// Code used by both the website and the dashboard lives in ../shared.
const shared = fileURLToPath(new URL('../shared', import.meta.url))

// https://vitejs.dev/config/
export default defineConfig(({ command }) => ({
  // In production the dashboard lives at /admin on the same server as the website
  // (see Backend/app.js). In development it runs on its own port at /.
  base: command === 'build' ? '/admin/' : '/',
  plugins: [react()],
  resolve: {
    alias: { '@shared': shared },
    // shared/ has no node_modules of its own: always use this app's copy of
    // these packages (two copies of React would break hooks).
    dedupe: ['react', 'react-dom', 'axios'],
  },
  server: {
    // Staff dashboard. Fixed port so it matches the URL in Backend/.env (CORS).
    port: 5174,
    strictPort: true,
    // Forward /api/* to the backend, so the page and the API share one origin,
    // just like in production where Express serves both.
    proxy: { '/api': 'http://localhost:4000' },
    // Let the dev server read files from ../shared (outside this folder).
    fs: { allow: ['.', shared] },
  },
}))
