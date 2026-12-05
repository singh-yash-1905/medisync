import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig(({ command }) => ({
  // In production the dashboard lives at /admin on the same server as the website
  // (see Backend/app.js). In development it runs on its own port at /.
  base: command === 'build' ? '/admin/' : '/',
  plugins: [react()],
  server: {
    // Staff dashboard. Fixed port so it matches the URL in Backend/.env (CORS).
    port: 5174,
    strictPort: true,
    // Forward /api/* to the backend, so the page and the API share one origin
    // (the same thing vercel.json does in production).
    proxy: { '/api': 'http://localhost:4000' },
  },
}))
