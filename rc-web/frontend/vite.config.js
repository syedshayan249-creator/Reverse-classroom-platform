import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// During development every request starting with /api is forwarded to the Node backend.
// This avoids CORS problems and means the frontend never needs the backend's address.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:5000', changeOrigin: true },
    },
  },
});
