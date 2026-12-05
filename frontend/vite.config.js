import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // Patient website. Fixed port so it matches FRONTEND_URL in Backend/.env (CORS).
  server: { port: 5173, strictPort: true },
})
