import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import { fileURLToPath } from 'node:url'

// Code used by both the website and the dashboard lives in ../shared.
const shared = fileURLToPath(new URL('../shared', import.meta.url))

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@shared': shared },
    // shared/ has no node_modules of its own: always use this app's copy of
    // these packages (two copies of React would break hooks).
    dedupe: ['react', 'react-dom', 'axios'],
  },
  server: {
    // Patient website. Fixed port so it matches the URL in Backend/.env (CORS).
    port: 5173,
    strictPort: true,
    // Forward /api/* to the backend, so the page and the API share one origin,
    // just like in production where Express serves both.
    proxy: { '/api': 'http://localhost:4000' },
    // Let the dev server read files from ../shared (outside this folder).
    fs: { allow: ['.', shared] },
  },
})
