import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Patient website. Fixed port so it matches the URL in Backend/.env (CORS).
    port: 5173,
    strictPort: true,
    // Forward /api/* to the backend, so the page and the API share one origin
    // (the same thing vercel.json does in production).
    proxy: { '/api': 'http://localhost:4000' },
  },
})
